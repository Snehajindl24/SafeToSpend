// Review — the queue of ambiguous transactions.
// Warm dark, editorial. Card per transaction with quick chip actions.
// Empty state feels celebratory. Two-mechanism undo: real rollback + Recently resolved.

import React, { useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Modal,
  Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getPendingTransactions,
  getResolvedTransactions,
  correctTransaction,
  shareTransaction,
  getPromises,
  undoResolve,
} from '../api';
import UndoToast from '../components/UndoToast';
import RecentlyResolved from '../components/RecentlyResolved';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

const TYPE_ACCENT = {
  flexible: { color: colors.sky,      soft: colors.skySoft },
  fixed:    { color: colors.lavender, soft: colors.lavenderSoft },
  goal:     { color: colors.sage,     soft: colors.sageSoft },
  cash:     { color: colors.butter,   soft: colors.butterSoft },
};

// ─── Picker Modal ─────────────────────────────────────────────────────────────
function PromisePickerModal({ visible, promises, onSelect, onCancel }) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.modalOverlay} onPress={onCancel}>
        <Pressable style={styles.modalCard}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Move to which promise?</Text>
          <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
            {promises.map(p => {
              const accent = TYPE_ACCENT[p.type] || TYPE_ACCENT.flexible;
              return (
                <PressableCard
                  key={p.id}
                  style={[styles.pickerRow, { backgroundColor: accent.soft }]}
                  onPress={() => onSelect(p)}
                >
                  <Text style={styles.pickerIcon}>{p.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerName}>{p.name}</Text>
                    <Text style={styles.pickerBalance}>
                      {formatAmt(p.remaining)} remaining
                    </Text>
                  </View>
                  <Text style={styles.pickerArrow}>→</Text>
                </PressableCard>
              );
            })}
          </ScrollView>
          <Pressable style={styles.modalCancel} onPress={onCancel}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Shared confirmation modal ────────────────────────────────────────────────
function ShareModal({ visible, amount, onConfirm, onCancel }) {
  const [count, setCount] = useState(2);
  const perPerson = Math.round(amount / count);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.modalOverlay} onPress={onCancel}>
        <Pressable style={styles.modalCard}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>Mark as shared</Text>
          <Text style={styles.modalNote}>
            Just a label. We won't wait for money back or auto-match a credit.
          </Text>
          <View style={styles.stepper}>
            <Pressable
              style={styles.stepperBtn}
              onPress={() => setCount(c => Math.max(2, c - 1))}
            >
              <Text style={styles.stepperBtnText}>−</Text>
            </Pressable>
            <Text style={styles.stepperValue}>{count}</Text>
            <Pressable style={styles.stepperBtn} onPress={() => setCount(c => c + 1)}>
              <Text style={styles.stepperBtnText}>+</Text>
            </Pressable>
          </View>
          <View style={styles.shareCalc}>
            <Text style={styles.shareCalcLabel}>
              {formatAmt(amount)} ÷ {count} people
            </Text>
            <Text style={styles.shareCalcValue}>{formatAmt(perPerson)}</Text>
            <Text style={styles.shareCalcSub}>each</Text>
          </View>
          <View style={styles.modalBtns}>
            <Pressable style={styles.modalBtnCancel} onPress={onCancel}>
              <Text style={styles.modalBtnCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.modalBtnConfirm}
              onPress={() => onConfirm(count)}
            >
              <Text style={styles.modalBtnConfirmText}>Confirm</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Review card ──────────────────────────────────────────────────────────────
function ReviewCard({ item, promises, onResolved }) {
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const isCredit = item.direction === 'credit';

  const suggestedAccent = item.suggested_promise_id
    ? TYPE_ACCENT[
        promises.find(p => p.id === item.suggested_promise_id)?.type || 'flexible'
      ]
    : TYPE_ACCENT.flexible;

  async function withSpinner(fn, resolvedMeta = {}) {
    setSaving(true);
    try {
      await fn();
      onResolved(item, resolvedMeta);
    } catch (e) {
      console.error(e);
      setSaving(false);
    }
  }

  function handleSuggested() {
    withSpinner(
      () => correctTransaction(item.id, { promise_id: item.suggested_promise_id }),
      { targetName: item.suggested_promise_name }
    );
  }
  function handlePickerSelect(p) {
    setShowPicker(false);
    withSpinner(
      () => correctTransaction(item.id, { promise_id: p.id }),
      { targetName: p.name }
    );
  }
  function handleShareConfirm(count) {
    setShowShare(false);
    withSpinner(async () => {
      await correctTransaction(item.id, {
        promise_id: item.suggested_promise_id || promises[0]?.id,
      });
      await shareTransaction(item.id, { split_count: count });
    }, { targetName: 'Shared' });
  }
  function handleRefund() {
    withSpinner(
      () => correctTransaction(item.id, {
        promise_id: item.suggested_promise_id || promises[0]?.id,
      }),
      { targetName: 'Refund' }
    );
  }

  return (
    <>
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardDesc}>{item.description}</Text>
            <Text style={styles.cardMeta}>{item.date} · {item.merchant_vpa}</Text>
          </View>
          <Text style={[styles.cardAmount, isCredit && { color: colors.sage }]}>
            {isCredit ? '+' : '−'}{formatAmt(item.amount)}
          </Text>
        </View>

        {item.suggested_promise_name && (
          <View style={[styles.suggestedBar, { backgroundColor: suggestedAccent.soft }]}>
            <Text style={styles.suggestedLabel}>OUR GUESS</Text>
            <Text style={styles.suggestedName}>{item.suggested_promise_name}</Text>
          </View>
        )}

        {saving ? (
          <View style={styles.savingRow}>
            <ActivityIndicator size="small" color={colors.ink} />
          </View>
        ) : (
          <View style={styles.chipRow}>
            {!isCredit ? (
              <>
                {item.suggested_promise_id && (
                  <ChipBtn
                    label={`✓ ${item.suggested_promise_name}`}
                    primary
                    onPress={handleSuggested}
                  />
                )}
                <ChipBtn label="Shared" onPress={() => setShowShare(true)} />
                <ChipBtn label="Other…" onPress={() => setShowPicker(true)} />
              </>
            ) : (
              <>
                <ChipBtn label="Add to promise" onPress={() => setShowPicker(true)} />
                <ChipBtn label="Refund" onPress={handleRefund} />
                <ChipBtn label="Other…" onPress={() => setShowPicker(true)} />
              </>
            )}
          </View>
        )}
      </View>

      <PromisePickerModal
        visible={showPicker}
        promises={promises}
        onSelect={handlePickerSelect}
        onCancel={() => setShowPicker(false)}
      />
      <ShareModal
        visible={showShare}
        amount={item.amount}
        onConfirm={handleShareConfirm}
        onCancel={() => setShowShare(false)}
      />
    </>
  );
}

function ChipBtn({ label, onPress, primary }) {
  return (
    <PressableCard
      style={[styles.chipBtn, primary && styles.chipBtnPrimary]}
      onPress={onPress}
    >
      <Text style={[styles.chipBtnText, primary && styles.chipBtnTextPrimary]}>
        {label}
      </Text>
    </PressableCard>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ReviewScreen({ navigation }) {
  const [pending, setPending] = useState([]);
  const [resolved, setResolved] = useState([]);
  const [promises, setPromises] = useState([]);
  const [loading, setLoading] = useState(true);

  // Undo toast
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const lastResolvedId = useRef(null);

  async function load() {
    setLoading(true);
    const [pendingRes, resolvedRes, promiseRes] = await Promise.all([
      getPendingTransactions(),
      getResolvedTransactions(),
      getPromises(),
    ]);
    setPending(pendingRes.items);
    setResolved(resolvedRes.items);
    setPromises(promiseRes.promises);
    setLoading(false);
  }

  useFocusEffect(useCallback(() => { load(); }, []));

  function handleResolved(item, meta = {}) {
    lastResolvedId.current = item.id;
    const target = meta.targetName || 'a promise';
    setToastMessage(`Assigned to ${target}`);
    setToastVisible(true);
    load();
  }

  async function handleUndo() {
    const id = lastResolvedId.current;
    setToastVisible(false);
    if (!id) return;

    const result = await undoResolve(id);
    if (result.success) {
      // Refresh to show the item back in the queue
      load();
    }
    lastResolvedId.current = null;
  }

  function handleFix(resolvedItem) {
    navigation.navigate('Recategorize', {
      transactionId: resolvedItem.id,
      transactionDesc: resolvedItem.description,
      transactionAmount: resolvedItem.amount,
      transactionDirection: resolvedItem.direction,
      currentPromiseId: resolvedItem.promise_id,
      currentPromiseName:
        promises.find(p => p.id === resolvedItem.promise_id)?.name || 'Unknown',
    });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.ink} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>REVIEW QUEUE</Text>
          <Text style={styles.title}>
            {pending.length === 0 ? (
              <>All <Text style={styles.titleAccent}>clear</Text>.</>
            ) : (
              <>
                {pending.length} thing{pending.length !== 1 ? 's' : ''}{'\n'}
                need <Text style={styles.titleAccent}>your take.</Text>
              </>
            )}
          </Text>
        </View>

        {pending.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyGlow} />
            <Text style={styles.emptyIcon}>✓</Text>
            <Text style={styles.emptyTitle}>Nothing waiting.</Text>
            <Text style={styles.emptySub}>
              Every transaction is classified. We'll ping you when the next
              ambiguous one shows up.
            </Text>
          </View>
        ) : (
          <View style={styles.cardStack}>
            {pending.map(item => (
              <ReviewCard
                key={item.id}
                item={item}
                promises={promises}
                onResolved={handleResolved}
              />
            ))}
          </View>
        )}

        {resolved.length > 0 && (
          <View style={{ marginTop: spacing.xl }}>
            <RecentlyResolved items={resolved} onFix={handleFix} />
          </View>
        )}
      </ScrollView>

      <UndoToast
        visible={toastVisible}
        message={toastMessage}
        onUndo={handleUndo}
        onDismiss={() => setToastVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 100 },

  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: typography.serif,
    fontSize: 30,
    color: colors.ink,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  titleAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
    color: colors.butter,
  },

  cardStack: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
  },
  card: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
  },
  cardDesc: {
    fontFamily: typography.serifBold,
    fontSize: 17,
    color: colors.ink,
    letterSpacing: -0.2,
  },
  cardMeta: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 4,
  },
  cardAmount: {
    fontFamily: typography.serifBlack,
    fontSize: 20,
    color: colors.ink,
    letterSpacing: -0.3,
    marginLeft: spacing.sm,
  },

  suggestedBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  suggestedLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 9,
    color: colors.inkMuted,
    letterSpacing: 1.5,
  },
  suggestedName: {
    fontFamily: typography.sansSemibold,
    fontSize: 13,
    color: colors.ink,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  chipBtn: {
    backgroundColor: colors.bgHigh,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  chipBtnPrimary: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  chipBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 13,
    color: colors.ink,
  },
  chipBtnTextPrimary: {
    color: colors.primaryText,
  },
  savingRow: {
    padding: spacing.md,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },

  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
    position: 'relative',
  },
  emptyGlow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: colors.sage,
    opacity: 0.15,
    top: 40,
  },
  emptyIcon: {
    fontSize: 56,
    color: colors.sage,
    marginBottom: spacing.md,
    fontWeight: '900',
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    marginBottom: spacing.sm,
    letterSpacing: -0.3,
  },
  emptySub: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.bgElevated,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    borderTopWidth: 1,
    borderColor: colors.hairline,
    maxHeight: '85%',
  },
  modalHandle: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.hairlineStrong,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
  },
  modalNote: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  modalCancel: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    alignItems: 'center',
  },
  modalCancelText: {
    fontFamily: typography.sansMedium,
    fontSize: 15,
    color: colors.inkSoft,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  modalBtnCancel: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    alignItems: 'center',
  },
  modalBtnCancelText: {
    fontFamily: typography.sansMedium,
    fontSize: 15,
    color: colors.inkSoft,
  },
  modalBtnConfirm: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.ink,
    alignItems: 'center',
  },
  modalBtnConfirmText: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.primaryText,
  },

  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  pickerIcon: {
    fontSize: 22,
    marginRight: spacing.md,
  },
  pickerName: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  pickerBalance: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  pickerArrow: {
    fontFamily: typography.sansMedium,
    fontSize: 18,
    color: colors.inkMuted,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    marginTop: spacing.md,
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.bgHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    lineHeight: 26,
  },
  stepperValue: {
    fontFamily: typography.serifBlack,
    fontSize: 40,
    color: colors.ink,
    minWidth: 60,
    textAlign: 'center',
    letterSpacing: -1,
  },
  shareCalc: {
    backgroundColor: colors.butterSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  shareCalcLabel: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginBottom: 4,
  },
  shareCalcValue: {
    fontFamily: typography.serifBlack,
    fontSize: 32,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  shareCalcSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
});