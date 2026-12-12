import http from 'http';
import path from 'path';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  requireAuth,
  requireBridgeAuth,
  verifyClientToken,
  type AuthRequest,
  type BridgeRequest,
} from './src/middleware/auth.ts';
import {
  addTradeScreenshot,
  authenticateEmailUser,
  createStrategy,
  createTradingAccount,
  deleteTradeById,
  deleteTradeScreenshot,
  deleteTradingAccount,
  findAccountByBridgeTokenHash,
  getOrCreateUser,
  getWorkspaceState,
  registerEmailUser,
  rotateAccountBridgeToken,
  syncHistoricalTrades,
  syncLivePositions,
  updateRiskSettings,
  updateUserPreferences,
  upsertJournalEntry,
  deleteUserAccount,
  type LivePositionInput,
} from './src/db/queries.ts';
import { hashBridgeToken, signSessionToken } from './src/lib/crypto.ts';
import {
  MT5_CSV_TEMPLATE,
  parseMt5TradeReport,
  type NormalizedTradeInput,
} from './src/lib/mt5CsvParser.ts';

dotenv.config();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '5mb' }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientSocketMeta {
  userId?: number;
  bridgeAccount?: {
    id: number;
    userId: number;
    accountNumber: string;
    server: string;
    currency: string;
  };
}

const socketMeta = new WeakMap<WebSocket, ClientSocketMeta>();
const userRooms = new Map<number, Set<WebSocket>>();

function joinUserRoom(userId: number, ws: WebSocket) {
  let set = userRooms.get(userId);
  if (!set) {
    set = new Set();
    userRooms.set(userId, set);
  }
  set.add(ws);
}

function broadcastToUser(userId: number, event: string, payload: unknown) {
  const clients = userRooms.get(userId);
  if (!clients || clients.size === 0) return;
  const serialized = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

wss.on('connection', (ws) => {
  socketMeta.set(ws, {});

  ws.on('message', async (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        token?: string;
        bridgeToken?: string;
        positions?: LivePositionInput[];
        accountStats?: {
          balance?: number;
          equity?: number;
          margin?: number;
          freeMargin?: number;
          marginLevel?: number;
          leverage?: number;
        };
      };

      if (msg.type === 'auth' && typeof msg.token === 'string') {
        const verified = await verifyClientToken(msg.token);
        if (!verified) {
          ws.send(JSON.stringify({ event: 'auth:error', payload: { error: 'Invalid session' } }));
          return;
        }
        const dbUser = await getOrCreateUser({
          uid: verified.uid,
          email: verified.email,
          name: verified.name,
          provider: verified.provider,
        });
        const meta = socketMeta.get(ws) ?? {};
        meta.userId = dbUser.id;
        socketMeta.set(ws, meta);
        joinUserRoom(dbUser.id, ws);
        ws.send(JSON.stringify({ event: 'auth:ready', payload: { userId: dbUser.id } }));
        return;
      }

      if (msg.type === 'bridge_auth' && typeof msg.bridgeToken === 'string') {
        const account = await findAccountByBridgeTokenHash(hashBridgeToken(msg.bridgeToken.trim()));
        if (!account) {
          ws.send(JSON.stringify({ event: 'bridge:error', payload: { error: 'Invalid bridge token' } }));
          ws.close(1008, 'Unauthorized');
          return;
        }
        const meta = socketMeta.get(ws) ?? {};
        meta.bridgeAccount = account;
        socketMeta.set(ws, meta);
        ws.send(JSON.stringify({ event: 'bridge:ready', payload: { accountId: account.id } }));
        return;
      }

      if (msg.type === 'positions_tick') {
        const meta = socketMeta.get(ws);
        if (!meta?.bridgeAccount) {
          ws.send(JSON.stringify({ event: 'bridge:error', payload: { error: 'Not authenticated' } }));
          return;
        }
        const positions = Array.isArray(msg.positions) ? msg.positions : [];
        await syncLivePositions({
          userId: meta.bridgeAccount.userId,
          accountId: meta.bridgeAccount.id,
          positions,
          accountStats: msg.accountStats,
        });
        broadcastToUser(meta.bridgeAccount.userId, 'positions:update', {
          accountId: meta.bridgeAccount.id,
        });
      }
    } catch (error) {
      console.error('WebSocket message error:', error);
    }
  });

  ws.on('close', () => {
    const meta = socketMeta.get(ws);
    if (meta?.userId) {
      userRooms.get(meta.userId)?.delete(ws);
    }
  });
});

// Auth routes (Email + Password alongside Google Firebase Auth)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Please enter a valid trader name.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const user = await registerEmailUser({ name, email, password });
    const token = signSessionToken({ uid: user.uid, email: user.email, name: user.name });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        baseCurrency: user.baseCurrency,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'EMAIL_EXISTS') {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }
    console.error('Register route error:', error);
    res.status(500).json({ error: 'Failed to create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const user = await authenticateEmailUser({ email, password });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signSessionToken({ uid: user.uid, email: user.email, name: user.name });
    res.json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        baseCurrency: user.baseCurrency,
      },
    });
  } catch (error) {
    console.error('Login route error:', error);
    res.status(500).json({ error: 'Sign in failed.' });
  }
});

async function resolveDbUser(req: AuthRequest) {
  const verified = req.user!;
  return getOrCreateUser({
    uid: verified.uid,
    email: verified.email,
    name: verified.name,
    provider: verified.provider,
  });
}

// Workspace snapshot
app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const accountIdParam = req.query['accountId'];
    const accountId =
      typeof accountIdParam === 'string' && accountIdParam !== 'all'
        ? Number(accountIdParam)
        : undefined;
    const fromDate = typeof req.query['from'] === 'string' ? req.query['from'] : undefined;
    const toDate = typeof req.query['to'] === 'string' ? req.query['to'] : undefined;

    const snapshot = await getWorkspaceState(dbUser.id, {
      accountId: accountId && Number.isFinite(accountId) ? accountId : undefined,
      fromDate,
      toDate,
    });
    res.json(snapshot);
  } catch (error) {
    console.error('Workspace fetch error:', error);
    res.status(500).json({ error: 'Failed to load workspace data.' });
  }
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const { name, phone, timezone, baseCurrency } = req.body ?? {};
    const updated = await updateUserPreferences(dbUser.id, { name, phone, timezone, baseCurrency });
    res.json({ user: updated });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile settings.' });
  }
});

app.delete('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    await deleteUserAccount(dbUser.id);
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account.' });
  }
});

// MT5 Account Management
app.post('/api/accounts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const {
      label,
      broker,
      server,
      accountNumber,
      accountType,
      currency,
      leverage,
      initialBalance,
      investorPassword,
    } = req.body ?? {};

    if (
      typeof label !== 'string' ||
      !label.trim() ||
      typeof broker !== 'string' ||
      !broker.trim() ||
      typeof server !== 'string' ||
      !server.trim() ||
      typeof accountNumber !== 'string' ||
      !accountNumber.trim()
    ) {
      res.status(400).json({ error: 'Account label, broker, server, and MT5 login number are required.' });
      return;
    }

    const result = await createTradingAccount({
      userId: dbUser.id,
      label,
      broker,
      server,
      accountNumber,
      accountType: typeof accountType === 'string' ? accountType : 'demo',
      currency: typeof currency === 'string' ? currency : 'USD',
      leverage: Number(leverage) || 100,
      initialBalance: Number(initialBalance) || 0,
      investorPassword: typeof investorPassword === 'string' ? investorPassword : undefined,
    });

    res.status(201).json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create MT5 account.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/accounts/:id/rotate-token', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const accountId = Number(req.params['id']);
    if (!Number.isFinite(accountId)) {
      res.status(400).json({ error: 'Invalid account ID.' });
      return;
    }
    const result = await rotateAccountBridgeToken(dbUser.id, accountId);
    if (!result) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json(result);
  } catch (error) {
    console.error('Rotate token error:', error);
    res.status(500).json({ error: 'Failed to rotate bridge token.' });
  }
});

app.delete('/api/accounts/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const accountId = Number(req.params['id']);
    if (!Number.isFinite(accountId)) {
      res.status(400).json({ error: 'Invalid account ID.' });
      return;
    }
    const deleted = await deleteTradingAccount(dbUser.id, accountId);
    if (!deleted) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to remove MT5 account.' });
  }
});

// CSV / HTML Report Import Fallback
app.get('/api/trades/csv-template', (_req, res) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="mt5_trade_history_template.csv"');
  res.send(MT5_CSV_TEMPLATE);
});

app.post('/api/trades/import-csv', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const { accountId, content } = req.body ?? {};
    const numAccountId = Number(accountId);
    if (!Number.isFinite(numAccountId) || typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'Select an account and provide an MT5 CSV/HTML report.' });
      return;
    }

    const parsed = parseMt5TradeReport(content);
    if (parsed.length === 0) {
      res.status(400).json({
        error:
          'No closed trades found in the uploaded file. Ensure headers include Symbol, Type, Volume, OpenTime/CloseTime, Price, and Profit.',
      });
      return;
    }

    const summary = await syncHistoricalTrades({
      userId: dbUser.id,
      accountId: numAccountId,
      tradesInput: parsed,
      syncType: 'csv_import',
    });

    broadcastToUser(dbUser.id, 'workspace:sync', { accountId: numAccountId });
    res.json({ ...summary, parsedCount: parsed.length });
  } catch (error) {
    console.error('CSV import error:', error);
    res.status(500).json({ error: 'Failed to import trade report.' });
  }
});

// Manual Trade Entry
app.post('/api/trades/manual', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const body = req.body ?? {};
    const accountId = Number(body.accountId);
    if (!Number.isFinite(accountId)) {
      res.status(400).json({ error: 'Please select an MT5 trading account first.' });
      return;
    }

    const symbol = typeof body.symbol === 'string' ? body.symbol.trim().toUpperCase() : '';
    const side = body.side === 'SELL' ? 'SELL' : 'BUY';
    const volume = Number(body.volume);
    const entryPrice = Number(body.entryPrice);
    const exitPrice = Number(body.exitPrice);
    const grossProfit = Number(body.grossProfit);

    if (!symbol || !Number.isFinite(volume) || volume <= 0 || !Number.isFinite(entryPrice) || !Number.isFinite(exitPrice) || !Number.isFinite(grossProfit)) {
      res.status(400).json({ error: 'Symbol, volume, entry price, exit price, and P&L are required.' });
      return;
    }

    const openTime = body.openTime ? new Date(body.openTime).toISOString() : new Date(Date.now() - 3600_000).toISOString();
    const closeTime = body.closeTime ? new Date(body.closeTime).toISOString() : new Date().toISOString();
    const ticket = body.externalTicket?.trim() || `MAN-${Date.now()}`;

    const tradeInput: NormalizedTradeInput = {
      externalTicket: ticket,
      positionId: ticket,
      symbol,
      side,
      volume,
      entryPrice,
      exitPrice,
      stopLoss: body.stopLoss ? Number(body.stopLoss) : null,
      takeProfit: body.takeProfit ? Number(body.takeProfit) : null,
      grossProfit,
      commission: Number(body.commission) || 0,
      swap: Number(body.swap) || 0,
      fee: Number(body.fee) || 0,
      openTime,
      closeTime,
      comment: typeof body.comment === 'string' ? body.comment : null,
      source: 'manual',
    };

    const result = await syncHistoricalTrades({
      userId: dbUser.id,
      accountId,
      tradesInput: [tradeInput],
      syncType: 'manual',
    });

    broadcastToUser(dbUser.id, 'workspace:sync', { accountId });
    res.status(201).json(result);
  } catch (error) {
    console.error('Manual trade create error:', error);
    res.status(500).json({ error: 'Failed to log trade.' });
  }
});

app.delete('/api/trades/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const tradeId = Number(req.params['id']);
    if (!Number.isFinite(tradeId)) {
      res.status(400).json({ error: 'Invalid trade ID.' });
      return;
    }
    const deleted = await deleteTradeById(dbUser.id, tradeId);
    if (!deleted) {
      res.status(404).json({ error: 'Trade not found.' });
      return;
    }
    broadcastToUser(dbUser.id, 'workspace:sync', { accountId: deleted.accountId });
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete trade error:', error);
    res.status(500).json({ error: 'Failed to delete trade.' });
  }
});

// Journal Entries & Screenshots
app.put('/api/journal/:tradeId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const tradeId = Number(req.params['tradeId']);
    if (!Number.isFinite(tradeId)) {
      res.status(400).json({ error: 'Invalid trade ID.' });
      return;
    }
    const body = req.body ?? {};
    const entry = await upsertJournalEntry({
      userId: dbUser.id,
      tradeId,
      strategyId:
        body.strategyId === null || body.strategyId === ''
          ? null
          : Number.isFinite(Number(body.strategyId))
            ? Number(body.strategyId)
            : undefined,
      setup: typeof body.setup === 'string' ? body.setup : undefined,
      entryReason: typeof body.entryReason === 'string' ? body.entryReason : undefined,
      exitReason: typeof body.exitReason === 'string' ? body.exitReason : undefined,
      marketConditions: typeof body.marketConditions === 'string' ? body.marketConditions : undefined,
      emotionalState: typeof body.emotionalState === 'string' ? body.emotionalState : undefined,
      mistakesMade: typeof body.mistakesMade === 'string' ? body.mistakesMade : undefined,
      lessonsLearned: typeof body.lessonsLearned === 'string' ? body.lessonsLearned : undefined,
      notes: typeof body.notes === 'string' ? body.notes : undefined,
      tags: Array.isArray(body.tags) ? body.tags : [],
      rating: Number.isFinite(Number(body.rating)) ? Number(body.rating) : null,
      followedPlan: typeof body.followedPlan === 'boolean' ? body.followedPlan : true,
    });
    res.json({ journalEntry: entry });
  } catch (error) {
    if (error instanceof Error && error.message === 'TRADE_NOT_FOUND') {
      res.status(404).json({ error: 'Trade not found.' });
      return;
    }
    console.error('Save journal error:', error);
    res.status(500).json({ error: 'Failed to save journal entry.' });
  }
});

app.post('/api/journal/:tradeId/screenshots', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const tradeId = Number(req.params['tradeId']);
    const { imageDataUrl, caption, timeframe } = req.body ?? {};
    if (!Number.isFinite(tradeId) || typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'Valid trade ID and image are required.' });
      return;
    }
    const screenshot = await addTradeScreenshot({
      userId: dbUser.id,
      tradeId,
      imageDataUrl,
      caption: typeof caption === 'string' ? caption : undefined,
      timeframe: typeof timeframe === 'string' ? timeframe : undefined,
    });
    res.status(201).json({ screenshot });
  } catch (error) {
    if (error instanceof Error && error.message === 'INVALID_IMAGE') {
      res.status(400).json({ error: 'Only PNG/JPEG/WEBP images (<= 2MB) or HTTPS URLs are permitted.' });
      return;
    }
    console.error('Screenshot upload error:', error);
    res.status(500).json({ error: 'Failed to save screenshot.' });
  }
});

app.delete('/api/screenshots/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const id = Number(req.params['id']);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid screenshot ID.' });
      return;
    }
    const deleted = await deleteTradeScreenshot(dbUser.id, id);
    if (!deleted) {
      res.status(404).json({ error: 'Screenshot not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete screenshot error:', error);
    res.status(500).json({ error: 'Failed to delete screenshot.' });
  }
});

// Strategies & Risk Settings
app.post('/api/strategies', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const { name, description, rules, targetRiskReward } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Strategy name is required.' });
      return;
    }
    const strategy = await createStrategy({
      userId: dbUser.id,
      name,
      description: typeof description === 'string' ? description : undefined,
      rules: typeof rules === 'string' ? rules : undefined,
      targetRiskReward: Number(targetRiskReward) || 2.0,
    });
    res.status(201).json({ strategy });
  } catch (error) {
    console.error('Create strategy error:', error);
    res.status(500).json({ error: 'Failed to create strategy.' });
  }
});

app.put('/api/risk-settings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const dbUser = await resolveDbUser(req);
    const body = req.body ?? {};
    const updated = await updateRiskSettings(dbUser.id, {
      dailyLossLimit: Number(body.dailyLossLimit),
      weeklyLossLimit: Number(body.weeklyLossLimit),
      maxDrawdownLimitPct: Number(body.maxDrawdownLimitPct),
      maxRiskPerTradePct: Number(body.maxRiskPerTradePct),
      maxDailyTrades: Number(body.maxDailyTrades),
      maxLotSize: Number(body.maxLotSize),
      maxConsecutiveLosses: Number(body.maxConsecutiveLosses),
    });
    res.json({ riskSettings: updated });
  } catch (error) {
    console.error('Risk settings update error:', error);
    res.status(500).json({ error: 'Failed to update risk settings.' });
  }
});

// MT5 Connector Bridge REST API (authenticated via per-account Bridge Token)
app.post('/api/mt5/bridge/sync-history', requireBridgeAuth, async (req: BridgeRequest, res) => {
  try {
    const bridgeAcc = req.bridgeAccount!;
    const { trades: incomingTrades, accountStats } = req.body ?? {};
    if (!Array.isArray(incomingTrades)) {
      res.status(400).json({ error: 'Expected trades array.' });
      return;
    }

    const normalized: NormalizedTradeInput[] = incomingTrades
      .filter((t) => t && typeof t.symbol === 'string' && t.externalTicket)
      .map((t) => ({
        externalTicket: String(t.externalTicket),
        positionId: t.positionId ? String(t.positionId) : String(t.externalTicket),
        symbol: String(t.symbol).toUpperCase(),
        side: String(t.side).toUpperCase() === 'SELL' ? 'SELL' : 'BUY',
        volume: Number(t.volume) || 0,
        entryPrice: Number(t.entryPrice) || 0,
        exitPrice: Number(t.exitPrice) || 0,
        stopLoss: t.stopLoss ? Number(t.stopLoss) : null,
        takeProfit: t.takeProfit ? Number(t.takeProfit) : null,
        grossProfit: Number(t.grossProfit) || 0,
        commission: Number(t.commission) || 0,
        swap: Number(t.swap) || 0,
        fee: Number(t.fee) || 0,
        openTime: new Date(t.openTime).toISOString(),
        closeTime: new Date(t.closeTime).toISOString(),
        isPartialClose: Boolean(t.isPartialClose),
        dealCount: Number(t.dealCount) || 1,
        comment: typeof t.comment === 'string' ? t.comment : null,
        source: 'mt5',
        currency: bridgeAcc.currency,
      }));

    const result = await syncHistoricalTrades({
      userId: bridgeAcc.userId,
      accountId: bridgeAcc.id,
      tradesInput: normalized,
      syncType: 'historical',
      accountStats,
    });

    broadcastToUser(bridgeAcc.userId, 'workspace:sync', { accountId: bridgeAcc.id });
    res.json({ ok: true, ...result });
  } catch (error) {
    console.error('MT5 bridge history sync error:', error);
    res.status(500).json({ error: 'Bridge history sync failed.' });
  }
});

app.post('/api/mt5/bridge/positions', requireBridgeAuth, async (req: BridgeRequest, res) => {
  try {
    const bridgeAcc = req.bridgeAccount!;
    const { positions, accountStats } = req.body ?? {};
    const list: LivePositionInput[] = Array.isArray(positions) ? positions : [];

    const result = await syncLivePositions({
      userId: bridgeAcc.userId,
      accountId: bridgeAcc.id,
      positions: list,
      accountStats,
    });

    broadcastToUser(bridgeAcc.userId, 'positions:update', { accountId: bridgeAcc.id });
    res.json({ ok: true, ...result });
  } catch (error) {
    console.error('MT5 bridge positions sync error:', error);
    res.status(500).json({ error: 'Bridge positions sync failed.' });
  }
});

// Serve downloadable connector scripts cleanly from /mt5_connector
app.get('/api/mt5/connector/:filename', (req, res) => {
  const allowed: Record<string, string> = {
    'mt5_bridge.py': 'mt5_bridge.py',
    'MagnetJournalBridge.mq5': 'MagnetJournalBridge.mq5',
    'requirements.txt': 'requirements.txt',
    'README.md': 'README.md',
  };
  const safeName = allowed[req.params['filename'] ?? ''];
  if (!safeName) {
    res.status(404).json({ error: 'File not found.' });
    return;
  }
  const baseDir = path.resolve(process.cwd(), 'mt5_connector');
  const resolved = path.resolve(baseDir, safeName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    res.status(403).json({ error: 'Forbidden.' });
    return;
  }
  res.download(resolved, safeName);
});

async function startServer() {
  const port = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(port, '0.0.0.0', () => {
    console.log(`Magnet Journal server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
