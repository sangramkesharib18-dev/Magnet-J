import { eq, and, desc, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  users,
  tradingAccounts,
  tradingStrategies,
  trades,
  openPositions,
  journalEntries,
  tradeScreenshots,
  dailyPerformance,
  riskSettings,
  syncLogs,
} from './schema.ts';
import { hashPassword, verifyPassword, generateBridgeToken } from '../lib/crypto.ts';
import type { NormalizedTradeInput } from '../lib/mt5CsvParser.ts';

export interface LivePositionInput {
  externalTicket: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  volume: number;
  entryPrice: number;
  currentPrice: number;
  stopLoss?: number | null;
  takeProfit?: number | null;
  floatingProfit?: number;
  swap?: number;
  commission?: number;
  openTime: string;
  comment?: string | null;
}

export async function getOrCreateUser(params: {
  uid: string;
  email: string;
  name: string;
  provider?: 'google' | 'email';
}) {
  const existing = await db.select().from(users).where(eq(users.uid, params.uid)).limit(1);
  if (existing.length > 0) {
    const user = existing[0];
    if (user && user.name !== params.name && params.name) {
      const updated = await db
        .update(users)
        .set({ name: params.name, updatedAt: new Date() })
        .where(eq(users.id, user.id))
        .returning();
      if (updated[0]) return updated[0];
    }
    if (user) return user;
  }

  const byEmail = await db.select().from(users).where(eq(users.email, params.email)).limit(1);
  if (byEmail.length > 0) {
    const user = byEmail[0];
    if (user) {
      const updated = await db
        .update(users)
        .set({ uid: params.uid, name: params.name ? params.name : user.name, updatedAt: new Date() })
        .where(eq(users.id, user.id))
        .returning();
      if (updated[0]) return updated[0];
    }
  }

  const inserted = await db
    .insert(users)
    .values({
      uid: params.uid,
      email: params.email,
      name: params.name ? params.name : params.email.split('@')[0],
      authProvider: params.provider ?? 'google',
    })
    .returning();

  const newUser = inserted[0];
  if (newUser) {
    await db.insert(riskSettings).values({ userId: newUser.id }).onConflictDoNothing();
    return newUser;
  }
  throw new Error('Failed to create user');
}

export async function registerEmailUser(params: { name: string; email: string; password: string }) {
  const existing = await db.select().from(users).where(eq(users.email, params.email)).limit(1);
  if (existing.length > 0) {
    throw new Error('EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(params.password);
  const uid = `mj_usr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email: params.email,
      name: params.name,
      passwordHash,
      authProvider: 'email',
    })
    .returning();

  const user = inserted[0];
  if (!user) throw new Error('Failed to create user');

  await db.insert(riskSettings).values({ userId: user.id }).onConflictDoNothing();
  return user;
}

export async function authenticateEmailUser(params: { email: string; password: string }) {
  const existing = await db.select().from(users).where(eq(users.email, params.email)).limit(1);
  if (existing.length === 0) return null;
  const user = existing[0];
  if (!user || !user.passwordHash) return null;

  const valid = await verifyPassword(params.password, user.passwordHash);
  if (!valid) return null;
  return user;
}

export async function updateUserPreferences(
  userId: number,
  params: { name?: string; phone?: string; timezone?: string; baseCurrency?: string },
) {
  const setValues: Record<string, any> = { updatedAt: new Date() };
  if (typeof params.name === 'string' && params.name.trim()) setValues['name'] = params.name.trim();
  if (typeof params.phone === 'string') setValues['phone'] = params.phone.trim();
  if (typeof params.timezone === 'string' && params.timezone.trim()) setValues['timezone'] = params.timezone.trim();
  if (typeof params.baseCurrency === 'string' && params.baseCurrency.trim()) setValues['baseCurrency'] = params.baseCurrency.trim();

  const updated = await db
    .update(users)
    .set(setValues)
    .where(eq(users.id, userId))
    .returning();
  return updated[0] ?? null;
}

export async function deleteUserAccount(userId: number) {
  try {
    const deleted = await db
      .delete(users)
      .where(eq(users.id, userId))
      .returning({ id: users.id });
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Delete user account failed:', error);
    throw new Error('Failed to delete account.', { cause: error });
  }
}

export async function createTradingAccount(params: {
  userId: number;
  label: string;
  broker: string;
  server: string;
  accountNumber: string;
  accountType?: string;
  currency?: string;
  leverage?: number;
  initialBalance?: number;
  investorPassword?: string;
}) {
  const { rawToken, tokenHash, tokenPrefix } = generateBridgeToken();

  const inserted = await db
    .insert(tradingAccounts)
    .values({
      userId: params.userId,
      label: params.label,
      broker: params.broker,
      server: params.server,
      accountNumber: params.accountNumber,
      accountType: params.accountType ?? 'demo',
      currency: params.currency ?? 'USD',
      leverage: params.leverage ?? 100,
      balance: params.initialBalance ?? 0,
      equity: params.initialBalance ?? 0,
      freeMargin: params.initialBalance ?? 0,
      bridgeTokenHash: tokenHash,
      bridgeTokenPrefix: tokenPrefix,
      connectionStatus: 'disconnected',
    })
    .returning();

  const account = inserted[0];
  if (!account) throw new Error('Failed to create account');

  return {
    account,
    bridgeToken: rawToken,
  };
}

export async function rotateAccountBridgeToken(userId: number, accountId: number) {
  const acc = await db
    .select()
    .from(tradingAccounts)
    .where(and(eq(tradingAccounts.id, accountId), eq(tradingAccounts.userId, userId)))
    .limit(1);

  if (acc.length === 0) return null;

  const { rawToken, tokenHash, tokenPrefix } = generateBridgeToken();
  await db
    .update(tradingAccounts)
    .set({
      bridgeTokenHash: tokenHash,
      bridgeTokenPrefix: tokenPrefix,
      updatedAt: new Date(),
    })
    .where(eq(tradingAccounts.id, accountId));

  return {
    accountId,
    bridgeToken: rawToken,
    bridgeTokenPrefix: tokenPrefix,
  };
}

export async function deleteTradingAccount(userId: number, accountId: number) {
  const deleted = await db
    .delete(tradingAccounts)
    .where(and(eq(tradingAccounts.id, accountId), eq(tradingAccounts.userId, userId)))
    .returning({ id: tradingAccounts.id });
  return deleted[0] ?? null;
}

export async function findAccountByBridgeTokenHash(tokenHash: string) {
  const res = await db
    .select()
    .from(tradingAccounts)
    .where(eq(tradingAccounts.bridgeTokenHash, tokenHash))
    .limit(1);
  return res[0] ?? null;
}

function getTradingSession(date: Date): string {
  const utcHour = date.getUTCHours();
  if (utcHour >= 0 && utcHour < 8) return 'Asian';
  if (utcHour >= 7 && utcHour < 16) return 'London';
  if (utcHour >= 12 && utcHour < 21) return 'New York';
  return 'Sydney';
}

export async function syncHistoricalTrades(params: {
  userId: number;
  accountId: number;
  tradesInput: NormalizedTradeInput[];
  syncType: string;
  accountStats?: {
    balance?: number;
    equity?: number;
    margin?: number;
    freeMargin?: number;
    marginLevel?: number;
  };
}) {
  let importedCount = 0;
  let skippedCount = 0;

  for (const t of params.tradesInput) {
    const openTime = new Date(t.openTime);
    const closeTime = new Date(t.closeTime);
    const holdingSeconds = Math.max(0, Math.round((closeTime.getTime() - openTime.getTime()) / 1000));
    const netProfit = t.grossProfit + t.commission + t.swap + t.fee;
    const session = getTradingSession(openTime);

    try {
      await db
        .insert(trades)
        .values({
          userId: params.userId,
          accountId: params.accountId,
          externalTicket: t.externalTicket,
          positionId: t.positionId ?? t.externalTicket,
          symbol: t.symbol,
          side: t.side,
          volume: t.volume,
          entryPrice: t.entryPrice,
          exitPrice: t.exitPrice,
          stopLoss: t.stopLoss ?? null,
          takeProfit: t.takeProfit ?? null,
          grossProfit: t.grossProfit,
          commission: t.commission,
          swap: t.swap,
          fee: t.fee,
          netProfit,
          openTime,
          closeTime,
          holdingSeconds,
          session,
          isPartialClose: t.isPartialClose ?? false,
          dealCount: t.dealCount ?? 1,
          currency: t.currency ?? 'USD',
          source: t.source ?? 'mt5',
          comment: t.comment ?? null,
        })
        .onConflictDoUpdate({
          target: [trades.accountId, trades.externalTicket],
          set: {
            exitPrice: t.exitPrice,
            grossProfit: t.grossProfit,
            commission: t.commission,
            swap: t.swap,
            fee: t.fee,
            netProfit,
            closeTime,
            holdingSeconds,
          },
        });
      importedCount++;
    } catch {
      skippedCount++;
    }

    const dateStr = closeTime.toISOString().split('T')[0]!;
    await updateDailyPerformance(params.userId, params.accountId, dateStr);
  }

  const updateFields: Record<string, any> = {
    lastSyncAt: new Date(),
    connectionStatus: 'connected',
    lastHeartbeatAt: new Date(),
  };

  if (params.accountStats) {
    if (Number.isFinite(params.accountStats.balance)) updateFields['balance'] = params.accountStats.balance;
    if (Number.isFinite(params.accountStats.equity)) updateFields['equity'] = params.accountStats.equity;
    if (Number.isFinite(params.accountStats.margin)) updateFields['margin'] = params.accountStats.margin;
    if (Number.isFinite(params.accountStats.freeMargin)) updateFields['freeMargin'] = params.accountStats.freeMargin;
    if (Number.isFinite(params.accountStats.marginLevel)) updateFields['marginLevel'] = params.accountStats.marginLevel;
  }

  await db.update(tradingAccounts).set(updateFields).where(eq(tradingAccounts.id, params.accountId));

  await db.insert(syncLogs).values({
    userId: params.userId,
    accountId: params.accountId,
    syncType: params.syncType,
    status: 'success',
    tradesImported: importedCount,
    duplicatesSkipped: skippedCount,
  });

  return { importedCount, skippedCount };
}

async function updateDailyPerformance(userId: number, accountId: number, tradeDate: string) {
  const dayTrades = await db
    .select()
    .from(trades)
    .where(
      and(
        eq(trades.accountId, accountId),
        sql`DATE(${trades.closeTime}) = ${tradeDate}`
      ),
    );

  let netProfit = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let winningTrades = 0;
  let losingTrades = 0;
  let totalVolume = 0;
  let commission = 0;
  let swap = 0;

  for (const t of dayTrades) {
    netProfit += t.netProfit;
    if (t.netProfit >= 0) {
      winningTrades++;
      grossProfit += t.netProfit;
    } else {
      losingTrades++;
      grossLoss += Math.abs(t.netProfit);
    }
    totalVolume += t.volume;
    commission += t.commission;
    swap += t.swap;
  }

  await db
    .insert(dailyPerformance)
    .values({
      userId,
      accountId,
      tradeDate,
      netProfit,
      grossProfit,
      grossLoss,
      totalTrades: dayTrades.length,
      winningTrades,
      losingTrades,
      totalVolume,
      commission,
      swap,
    })
    .onConflictDoUpdate({
      target: [dailyPerformance.accountId, dailyPerformance.tradeDate],
      set: {
        netProfit,
        grossProfit,
        grossLoss,
        totalTrades: dayTrades.length,
        winningTrades,
        losingTrades,
        totalVolume,
        commission,
        swap,
        updatedAt: new Date(),
      },
    });
}

export async function syncLivePositions(params: {
  userId: number;
  accountId: number;
  positions: LivePositionInput[];
  accountStats?: {
    balance?: number;
    equity?: number;
    margin?: number;
    freeMargin?: number;
    marginLevel?: number;
  };
}) {
  await db.delete(openPositions).where(eq(openPositions.accountId, params.accountId));

  if (params.positions.length > 0) {
    for (const p of params.positions) {
      const openTime = new Date(p.openTime);
      const floatingProfit = p.floatingProfit ?? 0;
      await db.insert(openPositions).values({
        userId: params.userId,
        accountId: params.accountId,
        externalTicket: p.externalTicket,
        symbol: p.symbol,
        side: p.side,
        volume: p.volume,
        entryPrice: p.entryPrice,
        currentPrice: p.currentPrice,
        stopLoss: p.stopLoss ?? null,
        takeProfit: p.takeProfit ?? null,
        floatingProfit,
        swap: p.swap ?? 0,
        commission: p.commission ?? 0,
        openTime,
        comment: p.comment ?? null,
      });
    }
  }

  const updateFields: Record<string, any> = {
    connectionStatus: 'connected',
    lastHeartbeatAt: new Date(),
  };

  if (params.accountStats) {
    if (Number.isFinite(params.accountStats.balance)) updateFields['balance'] = params.accountStats.balance;
    if (Number.isFinite(params.accountStats.equity)) updateFields['equity'] = params.accountStats.equity;
    if (Number.isFinite(params.accountStats.margin)) updateFields['margin'] = params.accountStats.margin;
    if (Number.isFinite(params.accountStats.freeMargin)) updateFields['freeMargin'] = params.accountStats.freeMargin;
    if (Number.isFinite(params.accountStats.marginLevel)) updateFields['marginLevel'] = params.accountStats.marginLevel;
  }

  await db.update(tradingAccounts).set(updateFields).where(eq(tradingAccounts.id, params.accountId));

  return { updatedCount: params.positions.length };
}

export async function deleteTradeById(userId: number, tradeId: number) {
  const tr = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, tradeId), eq(trades.userId, userId)))
    .limit(1);
  if (tr.length === 0 || !tr[0]) return null;

  const trade = tr[0];
  await db.delete(trades).where(eq(trades.id, tradeId));
  const dateStr = new Date(trade.closeTime).toISOString().split('T')[0]!;
  await updateDailyPerformance(userId, trade.accountId, dateStr);

  return trade;
}

export async function upsertJournalEntry(params: {
  userId: number;
  tradeId: number;
  strategyId?: number | null;
  setup?: string;
  entryReason?: string;
  exitReason?: string;
  marketConditions?: string;
  emotionalState?: string;
  mistakesMade?: string;
  lessonsLearned?: string;
  notes?: string;
  tags?: string[];
  rating?: number | null;
  followedPlan?: boolean;
}) {
  const tradeCheck = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, params.tradeId), eq(trades.userId, params.userId)))
    .limit(1);
  if (tradeCheck.length === 0) {
    throw new Error('TRADE_NOT_FOUND');
  }

  const values: Record<string, any> = {
    userId: params.userId,
    tradeId: params.tradeId,
    updatedAt: new Date(),
  };

  if (params.strategyId !== undefined) values['strategyId'] = params.strategyId;
  if (params.setup !== undefined) values['setup'] = params.setup;
  if (params.entryReason !== undefined) values['entryReason'] = params.entryReason;
  if (params.exitReason !== undefined) values['exitReason'] = params.exitReason;
  if (params.marketConditions !== undefined) values['marketConditions'] = params.marketConditions;
  if (params.emotionalState !== undefined) values['emotionalState'] = params.emotionalState;
  if (params.mistakesMade !== undefined) values['mistakesMade'] = params.mistakesMade;
  if (params.lessonsLearned !== undefined) values['lessonsLearned'] = params.lessonsLearned;
  if (params.notes !== undefined) values['notes'] = params.notes;
  if (params.tags !== undefined) values['tags'] = params.tags;
  if (params.rating !== undefined) values['rating'] = params.rating;
  if (params.followedPlan !== undefined) values['followedPlan'] = params.followedPlan;

  const res = await db
    .insert(journalEntries)
    .values(values as any)
    .onConflictDoUpdate({
      target: journalEntries.tradeId,
      set: values,
    })
    .returning();

  return res[0] ?? null;
}

export async function addTradeScreenshot(params: {
  userId: number;
  tradeId: number;
  imageDataUrl: string;
  caption?: string;
  timeframe?: string;
}) {
  const tr = await db
    .select()
    .from(trades)
    .where(and(eq(trades.id, params.tradeId), eq(trades.userId, params.userId)))
    .limit(1);
  if (tr.length === 0) throw new Error('TRADE_NOT_FOUND');

  if (
    !params.imageDataUrl.startsWith('data:image/') &&
    !params.imageDataUrl.startsWith('https://')
  ) {
    throw new Error('INVALID_IMAGE');
  }

  const je = await db
    .select()
    .from(journalEntries)
    .where(eq(journalEntries.tradeId, params.tradeId))
    .limit(1);

  const inserted = await db
    .insert(tradeScreenshots)
    .values({
      userId: params.userId,
      tradeId: params.tradeId,
      journalEntryId: je[0]?.id ?? null,
      caption: params.caption ?? null,
      timeframe: params.timeframe ?? null,
      imageDataUrl: params.imageDataUrl,
    })
    .returning();

  return inserted[0] ?? null;
}

export async function deleteTradeScreenshot(userId: number, screenshotId: number) {
  const deleted = await db
    .delete(tradeScreenshots)
    .where(and(eq(tradeScreenshots.id, screenshotId), eq(tradeScreenshots.userId, userId)))
    .returning({ id: tradeScreenshots.id });
  return deleted[0] ?? null;
}

export async function createStrategy(params: {
  userId: number;
  name: string;
  description?: string;
  rules?: string;
  targetRiskReward?: number;
}) {
  const inserted = await db
    .insert(tradingStrategies)
    .values({
      userId: params.userId,
      name: params.name,
      description: params.description ?? null,
      rules: params.rules ?? null,
      targetRiskReward: params.targetRiskReward ?? 2.0,
    })
    .returning();
  return inserted[0] ?? null;
}

export async function updateRiskSettings(
  userId: number,
  params: {
    dailyLossLimit: number;
    weeklyLossLimit: number;
    maxDrawdownLimitPct: number;
    maxRiskPerTradePct: number;
    maxDailyTrades: number;
    maxLotSize: number;
    maxConsecutiveLosses: number;
  },
) {
  const updated = await db
    .insert(riskSettings)
    .values({
      userId,
      ...params,
    })
    .onConflictDoUpdate({
      target: riskSettings.userId,
      set: {
        ...params,
        updatedAt: new Date(),
      },
    })
    .returning();
  return updated[0] ?? null;
}

export async function getWorkspaceState(
  userId: number,
  filters?: { accountId?: number; fromDate?: string; toDate?: string },
) {
  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = userRows[0];
  if (!user) throw new Error('User not found');

  const accounts = await db
    .select()
    .from(tradingAccounts)
    .where(eq(tradingAccounts.userId, userId));

  const strategies = await db
    .select()
    .from(tradingStrategies)
    .where(eq(tradingStrategies.userId, userId));

  const riskRes = await db
    .select()
    .from(riskSettings)
    .where(eq(riskSettings.userId, userId))
    .limit(1);

  const risk = riskRes[0] ?? {
    dailyLossLimit: 500,
    weeklyLossLimit: 1500,
    maxDrawdownLimitPct: 8,
    maxRiskPerTradePct: 1.5,
    maxDailyTrades: 6,
    maxLotSize: 5.0,
    maxConsecutiveLosses: 3,
  };

  let tradesQuery = db.select().from(trades).where(eq(trades.userId, userId));
  let openPosQuery = db.select().from(openPositions).where(eq(openPositions.userId, userId));
  let dailyPerfQuery = db.select().from(dailyPerformance).where(eq(dailyPerformance.userId, userId));

  if (filters?.accountId) {
    tradesQuery = db
      .select()
      .from(trades)
      .where(and(eq(trades.userId, userId), eq(trades.accountId, filters.accountId))) as any;
    openPosQuery = db
      .select()
      .from(openPositions)
      .where(and(eq(openPositions.userId, userId), eq(openPositions.accountId, filters.accountId))) as any;
    dailyPerfQuery = db
      .select()
      .from(dailyPerformance)
      .where(and(eq(dailyPerformance.userId, userId), eq(dailyPerformance.accountId, filters.accountId))) as any;
  }

  const allTrades = await tradesQuery.orderBy(desc(trades.closeTime));
  const allOpenPositions = await openPosQuery;
  const allDailyPerf = await dailyPerfQuery;

  const tradeIds = allTrades.map((t) => t.id);
  const journals = tradeIds.length > 0 ? await db.select().from(journalEntries).where(sql`trade_id = ANY(${tradeIds})`) : [];
  const screenshots = tradeIds.length > 0 ? await db.select().from(tradeScreenshots).where(sql`trade_id = ANY(${tradeIds})`) : [];

  const userSyncLogs = await db
    .select()
    .from(syncLogs)
    .where(eq(syncLogs.userId, userId))
    .orderBy(desc(syncLogs.createdAt))
    .limit(50);

  return {
    user: {
      id: user.id,
      uid: user.uid,
      email: user.email,
      name: user.name,
      phone: user.phone,
      timezone: user.timezone,
      baseCurrency: user.baseCurrency,
    },
    accounts,
    strategies,
    riskSettings: risk,
    trades: allTrades,
    openPositions: allOpenPositions,
    dailyPerformance: allDailyPerf,
    journalEntries: journals,
    screenshots,
    syncLogs: userSyncLogs,
  };
}
