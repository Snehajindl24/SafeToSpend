// ─── Mock API Layer ───────────────────────────────────────────────────────────
//
// Every function here matches the shape a real fetch() call would return.
// To connect the real backend: replace the body of each function with a fetch()
// to the corresponding URL. The calling components don't change.
//
// Simulated network delay: 300–600ms so loading states are always exercised.

import {
  store,
  getPromise,
  getPendingTxn,
  computeSafeToSpend,
  applyLedger,
  pushResolved,
  removePending,
  findTxnById,
  genId,
  captureForUndo,
  saveSnapshot,
  restoreFromSnapshot,
} from './store';

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
function jitter(base = 300, spread = 300) {
  return base + Math.random() * spread;
}
function serializePromise(p) {
  return { ...p, transactions: p.transactions ? [...p.transactions] : [] };
}

// ─── GET /safe-to-spend ───────────────────────────────────────────────────────
export async function getSafeToSpend() {
  await delay(jitter());
  return computeSafeToSpend();
}

// ─── GET /promises ────────────────────────────────────────────────────────────
export async function getPromises() {
  await delay(jitter());
  return { promises: store.promises.map(serializePromise) };
}

// ─── POST /promises ───────────────────────────────────────────────────────────
export async function createPromise({ name, type, starting_amount, cycle_period, icon }) {
  await delay(jitter());
  const defaultIcons = { flexible: '📂', fixed: '🔒', goal: '🎯', cash: '💵' };
  const newPromise = {
    id: genId('promise'),
    name, type,
    icon: icon || defaultIcons[type] || '📂',
    allocated: Number(starting_amount) || 0,
    remaining: type === 'goal' ? 0 : Number(starting_amount) || 0,
    cycle_period: cycle_period || null,
    cycle_days_remaining: cycle_period === 'weekly' ? 7 : cycle_period === 'monthly' ? 30 : null,
    active: true,
    trip_active: false,
    transactions: [],
  };
  store.promises.push(newPromise);
  return serializePromise(newPromise);
}

// ─── PATCH /promises/{id} ─────────────────────────────────────────────────────
export async function patchPromise(id, body) {
  await delay(jitter());
  const p = getPromise(id);
  if (!p) throw new Error(`Promise ${id} not found`);

  if (body.hasOwnProperty('allocated')) {
    const newTarget = Number(body.allocated);
    if (newTarget > p.allocated) p.allocated = newTarget;
  }

  if (body.hasOwnProperty('active')) {
    p.active = !!body.active;
    if (p.type === 'goal') p.trip_active = !!body.active;
  }

  if (body.hasOwnProperty('add_funds')) {
    const { amount, source_promise_id } = body.add_funds;
    const amt = Number(amount);
    if (source_promise_id) applyLedger(source_promise_id, amt, 'debit');
    applyLedger(id, amt, 'credit');
    p.transactions.unshift({
      id: genId('txn'),
      description: `Funded from ${source_promise_id ? getPromise(source_promise_id)?.name || 'budget' : 'budget'}`,
      amount: amt, direction: 'credit', promise_id: id,
      date: new Date().toISOString().split('T')[0],
      status: 'classified', shared: false,
    });
  }

  return serializePromise(p);
}

// ─── GET /promises/{id} ───────────────────────────────────────────────────────
export async function getPromiseById(id) {
  await delay(jitter());
  const p = getPromise(id);
  if (!p) throw new Error(`Promise ${id} not found`);
  return serializePromise(p);
}

// ─── GET /transactions?status=pending_review ──────────────────────────────────
export async function getPendingTransactions() {
  await delay(jitter());
  return { items: store.pendingTransactions.map(t => ({ ...t })) };
}

// ─── GET /transactions/resolved ───────────────────────────────────────────────
// Backend gap: added for the "Recently resolved" audit list. Backend team
// should expose this or fold into GET /transactions.
export async function getResolvedTransactions() {
  await delay(jitter(100, 100));
  return { items: store.resolvedTransactions.map(t => ({ ...t })) };
}

// ─── POST /transactions/{id}/correct ─────────────────────────────────────────
// Classify a pending transaction. Saves a snapshot first so undo can reverse it.
export async function correctTransaction(id, { promise_id }) {
  await delay(jitter());

  const txn = getPendingTxn(id);
  if (!txn) throw new Error(`Pending transaction ${id} not found`);
  const p = getPromise(promise_id);
  if (!p) throw new Error(`Promise ${promise_id} not found`);

  // NEW: Save snapshot BEFORE mutating
  saveSnapshot(id, captureForUndo(txn));

  applyLedger(promise_id, txn.amount, txn.direction);
  const classified = { ...txn, promise_id, status: 'classified' };
  p.transactions.unshift(classified);
  removePending(id);
  pushResolved(classified, { type: 'correct', promise_id, promise_name: p.name });

  return { success: true, transaction: classified };
}

// ─── POST /transactions/{id}/undo ─────────────────────────────────────────────
// NEW: Actually reverses the last classification. Backend gap — flagged.
export async function undoResolve(id) {
  await delay(jitter(100, 100));
  const restored = restoreFromSnapshot(id);
  if (!restored) {
    return { success: false, reason: 'snapshot_not_found' };
  }
  return { success: true };
}

// ─── POST /transactions/{id}/reassign ────────────────────────────────────────
export async function reassignTransaction(id, { promise_id }) {
  await delay(jitter());

  const found = findTxnById(id);
  if (!found) throw new Error(`Transaction ${id} not found`);

  const { txn } = found;
  const newPromise = getPromise(promise_id);
  if (!newPromise) throw new Error(`Promise ${promise_id} not found`);

  if (found.source === 'pending') {
    return correctTransaction(id, { promise_id });
  }

  const oldPromise = found.promise;
  applyLedger(oldPromise.id, txn.amount, txn.direction === 'debit' ? 'credit' : 'debit');
  applyLedger(promise_id, txn.amount, txn.direction);

  oldPromise.transactions = oldPromise.transactions.filter(t => t.id !== id);
  const updated = { ...txn, promise_id };
  newPromise.transactions.unshift(updated);

  pushResolved(updated, {
    type: 'reassign',
    from_promise_id: oldPromise.id, from_promise_name: oldPromise.name,
    promise_id, promise_name: newPromise.name,
  });

  return { success: true, transaction: updated };
}

// ─── POST /transactions/{id}/split ───────────────────────────────────────────
export async function splitTransaction(id, { splits }) {
  await delay(jitter());
  const found = findTxnById(id);
  if (!found) throw new Error(`Transaction ${id} not found`);

  const { txn } = found;
  const total = splits.reduce((s, sp) => s + Number(sp.amount), 0);
  if (Math.abs(total - txn.amount) > 1) {
    throw new Error(`Split amounts (${total}) must sum to transaction amount (${txn.amount})`);
  }

  if (found.source === 'classified' && found.promise) {
    found.promise.transactions = found.promise.transactions.filter(t => t.id !== id);
    applyLedger(found.promise.id, txn.amount, txn.direction === 'debit' ? 'credit' : 'debit');
  } else if (found.source === 'pending') {
    removePending(id);
  }

  const splitTxns = splits.map((sp, i) => {
    const p = getPromise(sp.promise_id);
    if (!p) throw new Error(`Promise ${sp.promise_id} not found`);
    applyLedger(sp.promise_id, Number(sp.amount), txn.direction);
    const splitTxn = {
      id: genId('txn'),
      description: `${txn.description} (split ${i + 1}/${splits.length})`,
      merchant_vpa: txn.merchant_vpa,
      amount: Number(sp.amount), direction: txn.direction,
      promise_id: sp.promise_id, date: txn.date,
      status: 'classified', shared: false, split_parent_id: id,
    };
    p.transactions.unshift(splitTxn);
    return splitTxn;
  });

  pushResolved({ ...txn, status: 'classified' }, {
    type: 'split',
    splits: splits.map((sp, i) => ({ ...sp, txn_id: splitTxns[i].id })),
  });

  return { success: true, transactions: splitTxns };
}

// ─── POST /transactions/{id}/share ───────────────────────────────────────────
export async function shareTransaction(id, { split_count }) {
  await delay(jitter());
  const found = findTxnById(id);
  if (!found) throw new Error(`Transaction ${id} not found`);

  const { txn } = found;
  const count = Number(split_count);
  if (count < 2) throw new Error('split_count must be at least 2');

  const perPerson = Math.round(txn.amount / count);
  txn.shared = true;
  txn.shared_count = count;
  txn.shared_per_person = perPerson;

  return {
    success: true, transaction: { ...txn }, per_person: perPerson,
    note: 'Shared flag applied. No reconciliation — incoming credits are not auto-matched.',
  };
}

// ─── POST /payments/pending ───────────────────────────────────────────────────
export async function createPendingPayment({ amount, merchant_vpa, source }) {
  await delay(jitter());
  const amt = Number(amount);

  const isFoodMerchant =
    merchant_vpa && (
      merchant_vpa.includes('zomato') ||
      merchant_vpa.includes('swiggy') ||
      merchant_vpa.includes('bigbasket') ||
      merchant_vpa.includes('food')
    );

  const predicted_promise_id = isFoodMerchant ? 'promise_food' : 'promise_travel';
  const promise = getPromise(predicted_promise_id);

  const before = promise?.remaining || 0;
  const after = Math.max(0, before - amt);
  const over_budget = before < amt;

  const payment_id = genId('pay');
  store.payments[payment_id] = {
    payment_id, amount: amt, merchant_vpa, source,
    predicted_promise_id, status: 'pending',
    created_at: new Date().toISOString(),
  };

  return {
    payment_id,
    predicted_promise_id,
    predicted_promise_name: promise?.name || 'Travel',
    impact: {
      promise_id: predicted_promise_id,
      promise_name: promise?.name || 'Travel',
      amount: amt, before, after, over_budget,
      cycle_days_remaining: promise?.cycle_days_remaining || 18,
      wont_affect: store.promises
        .filter(p => p.id !== predicted_promise_id && p.type === 'fixed')
        .slice(0, 2).map(p => p.name),
    },
  };
}

// ─── POST /payments/{id}/confirm ─────────────────────────────────────────────
export async function confirmPayment(paymentId) {
  await delay(jitter());
  const payment = store.payments[paymentId];
  if (!payment) throw new Error(`Payment ${paymentId} not found`);

  payment.status = 'confirmed';
  applyLedger(payment.predicted_promise_id, payment.amount, 'debit');

  const promise = getPromise(payment.predicted_promise_id);
  if (promise) {
    promise.transactions.unshift({
      id: genId('txn'),
      description: payment.merchant_vpa ? `Pay to ${payment.merchant_vpa}` : 'UPI payment',
      merchant_vpa: payment.merchant_vpa,
      amount: payment.amount, direction: 'debit',
      promise_id: payment.predicted_promise_id,
      date: new Date().toISOString().split('T')[0],
      status: 'classified', shared: false,
    });
  }
  return { status: 'confirmed', payment_id: paymentId };
}

// ─── GET /sync/status ─────────────────────────────────────────────────────────
export async function getSyncStatus() {
  await delay(jitter(100, 100));
  return { ...store.syncStatus };
}

// ─── GET /user ────────────────────────────────────────────────────────────────
export async function getUser() {
  await delay(jitter());
  return { ...store.user };
}

// ─── PATCH /user ──────────────────────────────────────────────────────────────
export async function patchUser(body) {
  await delay(jitter(100, 100));
  if (body.income_mode) store.user.income_mode = body.income_mode;
  return { ...store.user };
}

// ─── POST /aa/consent — STUB ──────────────────────────────────────────────────
export async function postAAConsent() {
  await delay(jitter(800, 400));
  return {
    status: 'stub_success',
    note: 'This is a placeholder. Real implementation will redirect to AA provider hosted flow.',
    consent_handle: 'STUB_CONSENT_HANDLE_' + Date.now(),
  };
}

// ─── Cash wallet specific actions ─────────────────────────────────────────────
export async function logCashSpend({ amount, category_promise_id }) {
  await delay(jitter());
  const cashPromise = getPromise('promise_cash');
  if (!cashPromise) throw new Error('Cash wallet not found');
  const amt = Number(amount);
  applyLedger('promise_cash', amt, 'debit');
  const txn = {
    id: genId('txn'),
    description: category_promise_id
      ? `Cash spend (${getPromise(category_promise_id)?.name || 'misc'})`
      : 'Cash spend',
    amount: amt, direction: 'debit', promise_id: 'promise_cash',
    date: new Date().toISOString().split('T')[0],
    status: 'classified', shared: false,
    category_promise_id: category_promise_id || null,
  };
  cashPromise.transactions.unshift(txn);
  return { success: true, transaction: txn };
}

export async function receiveCash({ amount, note }) {
  await delay(jitter());
  const cashPromise = getPromise('promise_cash');
  if (!cashPromise) throw new Error('Cash wallet not found');
  const amt = Number(amount);
  applyLedger('promise_cash', amt, 'credit');
  const txn = {
    id: genId('txn'),
    description: note || 'Cash received',
    amount: amt, direction: 'credit', promise_id: 'promise_cash',
    date: new Date().toISOString().split('T')[0],
    status: 'classified', shared: false,
  };
  cashPromise.transactions.unshift(txn);
  return { success: true, transaction: txn };
}

export async function atmWithdrawal({ amount }) {
  await delay(jitter());
  const cashPromise = getPromise('promise_cash');
  if (!cashPromise) throw new Error('Cash wallet not found');
  const amt = Number(amount);
  applyLedger('promise_cash', amt, 'credit');
  const txnId = genId('txn');
  const txn = {
    id: txnId, description: 'ATM withdrawal', amount: amt, direction: 'debit',
    promise_id: 'promise_cash',
    date: new Date().toISOString().split('T')[0],
    status: 'classified', shared: false,
  };
  cashPromise.transactions.unshift(txn);

  const pendingId = genId('pending');
  const pending = {
    id: pendingId,
    description: 'ATM withdrawal (cash)',
    merchant_vpa: 'ATM', amount: amt, direction: 'debit',
    date: new Date().toISOString().split('T')[0],
    status: 'pending_review', promise_id: null,
    suggested_promise_id: null, suggested_promise_name: null,
    confidence: 0, shared: false, shared_count: null, is_atm: true,
  };
  store.pendingTransactions.unshift(pending);

  return { success: true, transaction: txn, review_item_id: pendingId };
}