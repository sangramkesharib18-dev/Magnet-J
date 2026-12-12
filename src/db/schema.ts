import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  phone: text('phone').notNull().default(''),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider').notNull().default('google'),
  timezone: text('timezone').notNull().default('UTC'),
  baseCurrency: text('base_currency').notNull().default('USD'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const tradingAccounts = pgTable(
  'trading_accounts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    label: text('label').notNull(),
    broker: text('broker').notNull(),
    server: text('server').notNull(),
    accountNumber: text('account_number').notNull(),
    accountType: text('account_type').notNull().default('demo'),
    currency: text('currency').notNull().default('USD'),
    leverage: integer('leverage').notNull().default(100),
    balance: doublePrecision('balance').notNull().default(0),
    equity: doublePrecision('equity').notNull().default(0),
    margin: doublePrecision('margin').notNull().default(0),
    freeMargin: doublePrecision('free_margin').notNull().default(0),
    marginLevel: doublePrecision('margin_level').notNull().default(0),
    encryptedPassword: text('encrypted_password'),
    bridgeTokenHash: text('bridge_token_hash').notNull(),
    bridgeTokenPrefix: text('bridge_token_prefix').notNull(),
    connectionStatus: text('connection_status').notNull().default('disconnected'),
    lastSyncAt: timestamp('last_sync_at'),
    lastHeartbeatAt: timestamp('last_heartbeat_at'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('trading_accounts_user_server_num_idx').on(
      table.userId,
      table.server,
      table.accountNumber,
    ),
    index('trading_accounts_user_idx').on(table.userId),
    index('trading_accounts_bridge_hash_idx').on(table.bridgeTokenHash),
  ],
);

export const tradingStrategies = pgTable(
  'trading_strategies',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    name: text('name').notNull(),
    description: text('description'),
    rules: text('rules'),
    targetRiskReward: doublePrecision('target_risk_reward').default(2.0),
    color: text('color').notNull().default('emerald'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('trading_strategies_user_idx').on(table.userId)],
);

export const trades = pgTable(
  'trades',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: integer('account_id')
      .references(() => tradingAccounts.id, { onDelete: 'cascade' })
      .notNull(),
    externalTicket: text('external_ticket').notNull(),
    positionId: text('position_id'),
    symbol: text('symbol').notNull(),
    side: text('side').notNull(),
    volume: doublePrecision('volume').notNull(),
    entryPrice: doublePrecision('entry_price').notNull(),
    exitPrice: doublePrecision('exit_price').notNull(),
    stopLoss: doublePrecision('stop_loss'),
    takeProfit: doublePrecision('take_profit'),
    grossProfit: doublePrecision('gross_profit').notNull().default(0),
    commission: doublePrecision('commission').notNull().default(0),
    swap: doublePrecision('swap').notNull().default(0),
    fee: doublePrecision('fee').notNull().default(0),
    netProfit: doublePrecision('net_profit').notNull().default(0),
    riskAmount: doublePrecision('risk_amount'),
    riskRewardRatio: doublePrecision('risk_reward_ratio'),
    openTime: timestamp('open_time').notNull(),
    closeTime: timestamp('close_time').notNull(),
    holdingSeconds: integer('holding_seconds').notNull().default(0),
    session: text('session').notNull().default('London'),
    isPartialClose: boolean('is_partial_close').notNull().default(false),
    dealCount: integer('deal_count').notNull().default(1),
    strategyId: integer('strategy_id').references(() => tradingStrategies.id, {
      onDelete: 'set null',
    }),
    currency: text('currency').notNull().default('USD'),
    source: text('source').notNull().default('mt5'),
    comment: text('comment'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('trades_account_ticket_idx').on(table.accountId, table.externalTicket),
    index('trades_user_close_time_idx').on(table.userId, table.closeTime),
    index('trades_account_symbol_idx').on(table.accountId, table.symbol),
  ],
);

export const openPositions = pgTable(
  'open_positions',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: integer('account_id')
      .references(() => tradingAccounts.id, { onDelete: 'cascade' })
      .notNull(),
    externalTicket: text('external_ticket').notNull(),
    symbol: text('symbol').notNull(),
    side: text('side').notNull(),
    volume: doublePrecision('volume').notNull(),
    entryPrice: doublePrecision('entry_price').notNull(),
    currentPrice: doublePrecision('current_price').notNull(),
    stopLoss: doublePrecision('stop_loss'),
    takeProfit: doublePrecision('take_profit'),
    floatingProfit: doublePrecision('floating_profit').notNull().default(0),
    swap: doublePrecision('swap').notNull().default(0),
    commission: doublePrecision('commission').notNull().default(0),
    openTime: timestamp('open_time').notNull(),
    comment: text('comment'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('open_positions_account_ticket_idx').on(table.accountId, table.externalTicket),
    index('open_positions_user_idx').on(table.userId),
  ],
);

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tradeId: integer('trade_id')
      .references(() => trades.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    strategyId: integer('strategy_id').references(() => tradingStrategies.id, {
      onDelete: 'set null',
    }),
    setup: text('setup'),
    entryReason: text('entry_reason'),
    exitReason: text('exit_reason'),
    marketConditions: text('market_conditions'),
    emotionalState: text('emotional_state'),
    mistakesMade: text('mistakes_made'),
    lessonsLearned: text('lessons_learned'),
    notes: text('notes'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    rating: integer('rating'),
    followedPlan: boolean('followed_plan').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('journal_entries_user_idx').on(table.userId)],
);

export const tradeScreenshots = pgTable(
  'trade_screenshots',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    tradeId: integer('trade_id')
      .references(() => trades.id, { onDelete: 'cascade' })
      .notNull(),
    journalEntryId: integer('journal_entry_id').references(() => journalEntries.id, {
      onDelete: 'cascade',
    }),
    caption: text('caption'),
    timeframe: text('timeframe'),
    imageDataUrl: text('image_data_url').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('trade_screenshots_trade_idx').on(table.tradeId)],
);

export const dailyPerformance = pgTable(
  'daily_performance',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: integer('account_id')
      .references(() => tradingAccounts.id, { onDelete: 'cascade' })
      .notNull(),
    tradeDate: text('trade_date').notNull(),
    netProfit: doublePrecision('net_profit').notNull().default(0),
    grossProfit: doublePrecision('gross_profit').notNull().default(0),
    grossLoss: doublePrecision('gross_loss').notNull().default(0),
    totalTrades: integer('total_trades').notNull().default(0),
    winningTrades: integer('winning_trades').notNull().default(0),
    losingTrades: integer('losing_trades').notNull().default(0),
    totalVolume: doublePrecision('total_volume').notNull().default(0),
    commission: doublePrecision('commission').notNull().default(0),
    swap: doublePrecision('swap').notNull().default(0),
    maxDrawdown: doublePrecision('max_drawdown').notNull().default(0),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('daily_performance_account_date_idx').on(table.accountId, table.tradeDate),
    index('daily_performance_user_date_idx').on(table.userId, table.tradeDate),
  ],
);

export const riskSettings = pgTable('risk_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  accountId: integer('account_id').references(() => tradingAccounts.id, {
    onDelete: 'set null',
  }),
  dailyLossLimit: doublePrecision('daily_loss_limit').notNull().default(500),
  weeklyLossLimit: doublePrecision('weekly_loss_limit').notNull().default(1500),
  maxDrawdownLimitPct: doublePrecision('max_drawdown_limit_pct').notNull().default(8),
  maxRiskPerTradePct: doublePrecision('max_risk_per_trade_pct').notNull().default(1.5),
  maxDailyTrades: integer('max_daily_trades').notNull().default(6),
  maxLotSize: doublePrecision('max_lot_size').notNull().default(5.0),
  maxConsecutiveLosses: integer('max_consecutive_losses').notNull().default(3),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const syncLogs = pgTable(
  'account_synchronization_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    accountId: integer('account_id')
      .references(() => tradingAccounts.id, { onDelete: 'cascade' })
      .notNull(),
    syncType: text('sync_type').notNull(),
    status: text('status').notNull(),
    tradesImported: integer('trades_imported').notNull().default(0),
    duplicatesSkipped: integer('duplicates_skipped').notNull().default(0),
    positionsUpdated: integer('positions_updated').notNull().default(0),
    message: text('message'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('sync_logs_account_created_idx').on(table.accountId, table.createdAt)],
);

export const usersRelations = relations(users, ({ many, one }) => ({
  tradingAccounts: many(tradingAccounts),
  strategies: many(tradingStrategies),
  trades: many(trades),
  openPositions: many(openPositions),
  journalEntries: many(journalEntries),
  riskSettings: one(riskSettings),
}));

export const tradingAccountsRelations = relations(tradingAccounts, ({ one, many }) => ({
  user: one(users, { fields: [tradingAccounts.userId], references: [users.id] }),
  trades: many(trades),
  openPositions: many(openPositions),
  dailyPerformance: many(dailyPerformance),
  syncLogs: many(syncLogs),
}));

export const tradesRelations = relations(trades, ({ one, many }) => ({
  user: one(users, { fields: [trades.userId], references: [users.id] }),
  account: one(tradingAccounts, { fields: [trades.accountId], references: [tradingAccounts.id] }),
  strategy: one(tradingStrategies, { fields: [trades.strategyId], references: [tradingStrategies.id] }),
  journalEntry: one(journalEntries, { fields: [trades.id], references: [journalEntries.tradeId] }),
  screenshots: many(tradeScreenshots),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one, many }) => ({
  user: one(users, { fields: [journalEntries.userId], references: [users.id] }),
  trade: one(trades, { fields: [journalEntries.tradeId], references: [trades.id] }),
  strategy: one(tradingStrategies, { fields: [journalEntries.strategyId], references: [tradingStrategies.id] }),
  screenshots: many(tradeScreenshots),
}));
