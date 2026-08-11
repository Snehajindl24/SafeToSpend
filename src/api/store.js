// In-memory mock store seeded to match the prototype's default state exactly.
// All mutations here are synchronous; the API layer wraps them in simulated async delays.
// This module is the ONLY place that holds state — no component touches this directly.
//
// NEW: snapshots map holds pre-mutation state so undo can reverse a classification.

let nextId = 100;
const genId = (prefix = 'id') => `${prefix}_${++nextId}`;

// ─── Seed Promises ────────────────────────────────────────────────────────────
const seedPromises = [
  {
    id: 'promise_food', name: 'Food', type: 'flexible', icon: '🍱',
    allocated: 8000, remaining: 4200,
    cycle_period: 'monthly', cycle_days_remaining: 18, active: true,
    transactions: [
      { id: 'txn_f1', description: 'Zomato', merchant_vpa: 'zomato@okicici', amount: 450, direction: 'debit', promise_id: 'promise_food', date: '2025-01-10', status: 'classified', shared: false },
      { id: 'txn_f2', description: 'Swiggy', merchant_vpa: 'swiggy@ybl', amount: 380, direction: 'debit', promise_id: 'promise_food', date: '2025-01-09', status: 'classified', shared: false },
      { id: 'txn_f3', description: 'BigBasket', merchant_vpa: 'bigbasket@hdfcbank', amount: 1620, direction: 'debit', promise_id: 'promise_food', date: '2025-01-08', status: 'classified', shared: false },
      { id: 'txn_f4', description: 'More grocery', merchant_vpa: 'more@upi', amount: 750, direction: 'debit', promise_id: 'promise_food', date: '2025-01-07', status: 'classified', shared: false },
    ],
  },
  {
    id: 'promise_travel', name: 'Travel', type: 'flexible', icon: '🚗',
    allocated: 3000, remaining: 1850,
    cycle_period: 'monthly', cycle_days_remaining: 18, active: true,
    transactions: [
      { id: 'txn_t1', description: 'Ola', merchant_vpa: 'ola@hdfcbank', amount: 280, direction: 'debit', promise_id: 'promise_travel', date: '2025-01-10', status: 'classified', shared: false },
      { id: 'txn_t2', description: 'Uber', merchant_vpa: 'uber@ybl', amount: 370, direction: 'debit', promise_id: 'promise_travel', date: '2025-01-09', status: 'classified', shared: false },
      { id: 'txn_t3', description: 'Metro card', merchant_vpa: 'dmrc@upi', amount: 500, direction: 'debit', promise_id: 'promise_travel', date: '2025-01-06', status: 'classified', shared: false },
    ],
  },
  {
    id: 'promise_shopping', name: 'Shopping', type: 'flexible', icon: '🛍️',
    allocated: 4000, remaining: 2300,
    cycle_period: 'monthly', cycle_days_remaining: 18, active: true,
    transactions: [
      { id: 'txn_sh1', description: 'Amazon', merchant_vpa: 'amazon@apl', amount: 899, direction: 'debit', promise_id: 'promise_shopping', date: '2025-01-10', status: 'classified', shared: false },
      { id: 'txn_sh2', description: 'Myntra', merchant_vpa: 'myntra@upi', amount: 801, direction: 'debit', promise_id: 'promise_shopping', date: '2025-01-08', status: 'classified', shared: false },
    ],
  },
  {
    id: 'promise_goa', name: 'Goa trip', type: 'goal', icon: '🏖️',
    allocated: 15000, remaining: 9500,
    cycle_period: null, cycle_days_remaining: null, active: false, trip_active: false,
    transactions: [
      { id: 'txn_g1', description: 'Transfer to Goa goal', amount: 3000, direction: 'credit', promise_id: 'promise_goa', date: '2025-01-05', status: 'classified', shared: false },
      { id: 'txn_g2', description: 'Transfer to Goa goal', amount: 3500, direction: 'credit', promise_id: 'promise_goa', date: '2024-12-20', status: 'classified', shared: false },
      { id: 'txn_g3', description: 'Transfer to Goa goal', amount: 3000, direction: 'credit', promise_id: 'promise_goa', date: '2024-12-01', status: 'classified', shared: false },
    ],
  },
  {
    id: 'promise_emergency', name: 'Emergency', type: 'fixed', icon: '🛡️',
    allocated: 10000, remaining: 10000,
    cycle_period: 'monthly', cycle_days_remaining: 18, active: true, is_reserve: true,
    transactions: [],
  },
  {
    id: 'promise_rent', name: 'Rent', type: 'fixed', icon: '🏠',
    allocated: 18000, remaining: 18000,
    cycle_period: 'monthly', cycle_days_remaining: 18, active: true, is_reserve: false,
    transactions: [],
  },
  {
    id: 'promise_cash', name: 'Cash wallet', type: 'cash', icon: '💵',
    allocated: 0, remaining: 2400,
    cycle_period: null, cycle_days_remaining: null, active: true,
    transactions: [
      { id: 'txn_c1', description: 'ATM withdrawal', amount: 3000, direction: 'debit', promise_id: 'promise_cash', date: '2025-01-08', status: 'classified', shared: false },
      { id: 'txn_c2', description: 'Auto fare (cash)', amount: 120, direction: 'debit', promise_id: 'promise_cash', date: '2025-01-09', status: 'classified', shared: false },
      { id: 'txn_c3', description: 'Tea & snacks', amount: 80, direction: 'debit', promise_id: 'promise_cash', date: '2025-01-10', status: 'classified', shared: false },
    ],
  },
];

// ─── Seed Review Queue ────────────────────────────────────────────────────────
const seedPendingTransactions = [
  { id: 'pending_1', description: 'Paid Rahul S.',  merchant_vpa: 'rahuls@okaxis',  amount: 850,  direction: 'debit',  date: '2025-01-11', status: 'pending_review', promise_id: null, suggested_promise_id: 'promise_food',     suggested_promise_name: 'Food',     confidence: 0.82, shared: false, shared_count: null },
  { id: 'pending_2', description: 'UPI-8827366',    merchant_vpa: '8827366@paytm',  amount: 1200, direction: 'debit',  date: '2025-01-11', status: 'pending_review', promise_id: null, suggested_promise_id: 'promise_shopping', suggested_promise_name: 'Shopping', confidence: 0.55, shared: false, shared_count: null },
  { id: 'pending_3', description: 'Paid Ananya K.', merchant_vpa: 'ananyak@ybl',    amount: 3500, direction: 'credit', date: '2025-01-11', status: 'pending_review', promise_id: null, suggested_promise_id: 'promise_food',     suggested_promise_name: 'Food',     confidence: 0.60, shared: false, shared_count: null },
];

// ─── Seed User ────────────────────────────────────────────────────────────────
const seedUser = {
  id: 'user_1', name: 'Arjun Mehta', avatar_initials: 'AM', phone_masked: '+91 98●●● ●●●45',
  linked_accounts: [
    { id: 'acct_1', bank_name: 'HDFC Bank', masked_account: '●●●● 4821', linked_at: '2025-01-01', aa_provider: 'Finvu' },
  ],
  income_mode: 'fixed',
};

// ─── Store ────────────────────────────────────────────────────────────────────
let store = {
  promises: seedPromises.map(p => ({ ...p, transactions: [...p.transactions] })),
  pendingTransactions: seedPendingTransactions.map(t => ({ ...t })),
  resolvedTransactions: [],
  payments: {},
  user: { ...seedUser },
  syncStatus: { status: 'synced', last_synced_at: '2025-01-11T08:30:00.000Z' },
  // NEW: snapshots for undo. Keyed by transaction id → pre-mutation state.
  snapshots: {},
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getPromise(id) { return store.promises.find(p => p.id === id) || null; }
function getPendingTxn(id) { return store.pendingTransactions.find(t => t.id === id) || null; }

function computeSafeToSpend() {
  const food = getPromise('promise_food');
  const travel = getPromise('promise_travel');
  const shopping = getPromise('promise_shopping');
  const rent = getPromise('promise_rent');

  const discretionary_pool =
    (food?.remaining || 0) + (travel?.remaining || 0) + (shopping?.remaining || 0);

  const upcoming_bill = {
    name: rent?.name || 'Rent',
    amount: rent?.remaining || 18000,
    due_in_days: rent?.cycle_days_remaining || 18,
  };

  const margin = Math.round(discretionary_pool * 0.10);
  const low = Math.max(0, Math.round(discretionary_pool * 0.75));
  const high = Math.round(discretionary_pool * 0.85);

  return {
    low, high,
    cycle_days_remaining: food?.cycle_days_remaining || 18,
    income_mode: store.user.income_mode,
    breakdown: { discretionary_pool, upcoming_bill, margin },
  };
}

function applyLedger(promiseId, amount, direction) {
  const p = getPromise(promiseId);
  if (!p) return;
  if (direction === 'debit') {
    p.remaining = Math.max(0, p.remaining - amount);
  } else {
    p.remaining = p.remaining + amount;
  }
}

function pushResolved(txn, resolution) {
  store.resolvedTransactions.unshift({ ...txn, resolution, resolved_at: new Date().toISOString() });
  if (store.resolvedTransactions.length > 5) {
    store.resolvedTransactions = store.resolvedTransactions.slice(0, 5);
  }
}

function removePending(id) {
  store.pendingTransactions = store.pendingTransactions.filter(t => t.id !== id);
}

function findTxnById(id) {
  const pending = store.pendingTransactions.find(t => t.id === id);
  if (pending) return { txn: pending, source: 'pending' };
  for (const p of store.promises) {
    const txn = p.transactions.find(t => t.id === id);
    if (txn) return { txn, source: 'classified', promise: p };
  }
  return null;
}

// ─── NEW: Snapshot helpers for undo ───────────────────────────────────────────
// Save a deep snapshot of everything a mutation might touch, keyed by txn id.
function saveSnapshot(txnId, preState) {
  store.snapshots[txnId] = preState;
}

function loadSnapshot(txnId) {
  return store.snapshots[txnId] || null;
}

function clearSnapshot(txnId) {
  delete store.snapshots[txnId];
}

// Capture the pre-mutation state of a pending transaction and all promise balances.
function captureForUndo(pendingTxn) {
  return {
    pendingTxn: { ...pendingTxn },
    promises: store.promises.map(p => ({
      id: p.id,
      remaining: p.remaining,
      transactionIds: p.transactions.map(t => t.id),
    })),
    resolvedFirstId: store.resolvedTransactions[0]?.id || null,
  };
}

// Restore from snapshot: put the pending item back, revert balances, remove new txns.
function restoreFromSnapshot(txnId) {
  const snap = loadSnapshot(txnId);
  if (!snap) return false;

  // Restore pending transaction to the front of the queue
  if (!store.pendingTransactions.find(t => t.id === snap.pendingTxn.id)) {
    store.pendingTransactions.unshift(snap.pendingTxn);
  }

  // Restore promise balances and prune any transactions added after the snapshot
  for (const snapP of snap.promises) {
    const p = getPromise(snapP.id);
    if (!p) continue;
    p.remaining = snapP.remaining;
    p.transactions = p.transactions.filter(t => snapP.transactionIds.includes(t.id));
  }

  // Remove from resolved log
  store.resolvedTransactions = store.resolvedTransactions.filter(
    r => r.id !== snap.pendingTxn.id
  );

  clearSnapshot(txnId);
  return true;
}

export {
  store,
  getPromise,
  getPendingTxn,
  computeSafeToSpend,
  applyLedger,
  pushResolved,
  removePending,
  findTxnById,
  genId,
  saveSnapshot,
  loadSnapshot,
  clearSnapshot,
  captureForUndo,
  restoreFromSnapshot,
};