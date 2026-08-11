// Promise Detail — Netflix-warm-dark. Type-aware body (flexible/fixed/goal/cash),
// hero with animated number, big colored actions, transaction feed.

import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  SafeAreaView,
  Animated,
  Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getPromiseById,
  patchPromise,
  getPromises,
  logCashSpend,
  receiveCash,
  atmWithdrawal,
} from '../api';
import AnimatedNumber from '../components/AnimatedNumber';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

const TYPE_ACCENT = {
  flexible: { color: colors.sky,      soft: colors.skySoft,      deep: colors.skyDeep },
  fixed:    { color: colors.lavender, soft: colors.lavenderSoft, deep: colors.lavenderDeep },
  goal:     { color: colors.sage,     soft: colors.sageSoft,     deep: colors.sageDeep },
  cash:     { color: colors.butter,   soft: colors.butterSoft,   deep: colors.butterDeep },
};

// ─── Hero (type-aware) ────────────────────────────────────────────────────────
function Hero({ promise, accent }) {
  const { type, allocated, remaining, name, icon } = promise;

  let displayValue, displayLabel, secondary, progressPct;

  if (type === 'goal') {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    displayValue = remaining;
    displayLabel = `of ${formatAmt(allocated)} goal · ${Math.round(progressPct * 100)}% funded`;
  } else if (type === 'cash') {
    displayValue = remaining;
    displayLabel = 'in your wallet';
    progressPct = 1;
  } else {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    const overBudget = remaining <= 0;
    displayValue = remaining;
    displayLabel = overBudget
      ? `over budget by ${formatAmt(Math.abs(remaining))}`
      : `left of ${formatAmt(allocated)}`;
  }

  const showDayCount =
    type !== 'cash' && type !== 'goal' && !promise.is_reserve && promise.cycle_days_remaining != null;

  return (
    <View style={[styles.hero, { backgroundColor: accent.soft }]}>
      <View style={styles.heroTop}>
        <View style={styles.heroIconWrap}>
          <Text style={styles.heroIcon}>{icon}</Text>
        </View>
        {promise.trip_active && (
          <View style={[styles.liveBadge, { backgroundColor: colors.bgHigh }]}>
            <View style={[styles.liveDot, { backgroundColor: accent.color }]} />
            <Text style={[styles.liveBadgeText, { color: accent.color }]}>LIVE TRIP</Text>
          </View>
        )}
      </View>

      <Text style={styles.heroName}>{name}</Text>
      {showDayCount && (
        <Text style={styles.heroCycle}>
          Resets in {promise.cycle_days_remaining} day
          {promise.cycle_days_remaining !== 1 ? 's' : ''}
        </Text>
      )}

      <View style={styles.heroValueWrap}>
        <AnimatedNumber
          value={displayValue}
          prefix="₹"
          style={styles.heroValue}
          duration={900}
        />
        <Text style={styles.heroValueLabel}>{displayLabel}</Text>
      </View>

      {/* Progress */}
      {type !== 'cash' && (
        <View style={styles.heroProgressTrack}>
          <View
            style={[
              styles.heroProgressFill,
              {
                width: `${Math.min(100, Math.max(3, progressPct * 100))}%`,
                backgroundColor: accent.color,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

// ─── Action Button ────────────────────────────────────────────────────────────
function ActionButton({ label, subtitle, onPress, variant = 'primary', accent, icon }) {
  const isPrimary = variant === 'primary';
  return (
    <PressableCard
      style={[
        styles.actionBtn,
        isPrimary
          ? { backgroundColor: colors.ink }
          : { backgroundColor: colors.bgElevated, borderWidth: 1, borderColor: colors.hairline },
      ]}
      onPress={onPress}
    >
      {icon && (
        <View
          style={[
            styles.actionIcon,
            {
              backgroundColor: isPrimary
                ? 'rgba(245, 241, 234, 0.12)'
                : accent?.soft || colors.bgHigh,
            },
          ]}
        >
          <Text
            style={[
              styles.actionIconText,
              { color: isPrimary ? colors.primaryText : (accent?.color || colors.ink) },
            ]}
          >
            {icon}
          </Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={[styles.actionLabel, { color: isPrimary ? colors.primaryText : colors.ink }]}>
          {label}
        </Text>
        {subtitle && (
          <Text
            style={[
              styles.actionSub,
              { color: isPrimary ? 'rgba(18,16,14,0.6)' : colors.inkSoft },
            ]}
          >
            {subtitle}
          </Text>
        )}
      </View>
      <Text
        style={[
          styles.actionArrow,
          { color: isPrimary ? colors.primaryText : colors.inkMuted },
        ]}
      >
        →
      </Text>
    </PressableCard>
  );
}

// ─── Type-specific bodies ─────────────────────────────────────────────────────
function GoalBody({ promise, accent, onRaiseTarget, onAddMoney, onActivate }) {
  if (promise.trip_active) {
    return (
      <View style={styles.actionStack}>
        <View style={[styles.activeStrip, { backgroundColor: accent.soft }]}>
          <Text style={styles.activeStripEyebrow}>TRIP MODE ACTIVE</Text>
          <Text style={styles.activeStripText}>
            Expenses paid during this trip will be tagged automatically.
          </Text>
        </View>
        <ActionButton
          label="Log a trip expense"
          subtitle="Something you paid for during this trip"
          variant="primary"
          icon="+"
          onPress={onAddMoney}
        />
      </View>
    );
  }
  return (
    <View style={styles.actionStack}>
      <Text style={styles.sectionEyebrow}>WHAT YOU CAN DO</Text>
      <ActionButton
        label="Add money toward this goal"
        subtitle="Move from another promise"
        variant="primary"
        icon="+"
        onPress={onAddMoney}
      />
      <ActionButton
        label="Raise the target"
        subtitle="Change what 100% means. No money moves."
        variant="secondary"
        accent={accent}
        icon="↑"
        onPress={onRaiseTarget}
      />
      <ActionButton
        label="Activate trip mode"
        subtitle="Start tagging expenses to this trip"
        variant="secondary"
        accent={accent}
        icon="✈"
        onPress={onActivate}
      />
      <Text style={styles.helperNote}>
        Trip mode is manual, always. Even at 100%, we won't flip it for you.
      </Text>
    </View>
  );
}

function CashBody({ accent, onLogSpend, onReceiveCash, onATMWithdrawal }) {
  return (
    <View style={styles.actionStack}>
      <Text style={styles.sectionEyebrow}>WHAT YOU CAN DO</Text>
      <ActionButton
        label="Log a cash spend"
        subtitle="Something you paid for in cash"
        variant="primary"
        icon="−"
        onPress={onLogSpend}
      />
      <ActionButton
        label="I received cash"
        subtitle="Add to your wallet balance"
        variant="secondary"
        accent={accent}
        icon="+"
        onPress={onReceiveCash}
      />
      <ActionButton
        label="I withdrew from an ATM"
        subtitle="Adds to wallet + creates a review item"
        variant="secondary"
        accent={accent}
        icon="⌗"
        onPress={onATMWithdrawal}
      />
      <Text style={styles.helperNote}>
        ATM withdrawals don't auto-split. You decide what the cash counted against.
      </Text>
    </View>
  );
}

function FlexibleFixedBody({ promise, accent }) {
  return (
    <View style={styles.numbersRow}>
      <View style={styles.numberBox}>
        <Text style={styles.numberBoxLabel}>ALLOCATED</Text>
        <Text style={styles.numberBoxValue}>{formatAmt(promise.allocated)}</Text>
      </View>
      <View style={styles.numberBoxDivider} />
      <View style={styles.numberBox}>
        <Text style={styles.numberBoxLabel}>SPENT</Text>
        <Text style={styles.numberBoxValue}>
          {formatAmt(promise.allocated - promise.remaining)}
        </Text>
      </View>
    </View>
  );
}

// ─── Transaction row ──────────────────────────────────────────────────────────
function TransactionRow({ txn, onPress }) {
  const isCredit = txn.direction === 'credit';
  return (
    <PressableCard style={styles.txnRow} onPress={onPress}>
      <View style={styles.txnLeft}>
        <Text style={styles.txnDesc}>{txn.description}</Text>
        <Text style={styles.txnDate}>{txn.date}</Text>
        {txn.shared && (
          <View style={styles.txnSharedPill}>
            <Text style={styles.txnSharedText}>
              Shared · {txn.shared_count} · {formatAmt(txn.shared_per_person)}/ea
            </Text>
          </View>
        )}
      </View>
      <Text style={[styles.txnAmount, isCredit && { color: colors.sage }]}>
        {isCredit ? '+' : '−'}{formatAmt(txn.amount)}
      </Text>
    </PressableCard>
  );
}

// ─── Modals ───────────────────────────────────────────────────────────────────
function AmountModal({ visible, title, subtitle, placeholder, onConfirm, onCancel }) {
  const [value, setValue] = useState('');
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.modalOverlay} onPress={onCancel}>
        <Pressable style={styles.modalCard}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{title}</Text>
          {subtitle && <Text style={styles.modalSub}>{subtitle}</Text>}
          <View style={styles.modalAmountWrap}>
            <Text style={styles.modalAmountPrefix}>₹</Text>
            <TextInput
              style={styles.modalAmountInput}
              value={value}
              onChangeText={setValue}
              placeholder={placeholder || '0'}
              placeholderTextColor={colors.inkMuted}
              keyboardType="numeric"
              autoFocus
            />
          </View>
          <View style={styles.modalBtns}>
            <Pressable
              style={styles.modalBtnCancel}
              onPress={() => { setValue(''); onCancel(); }}
            >
              <Text style={styles.modalBtnCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={styles.modalBtnConfirm}
              onPress={() => { onConfirm(Number(value)); setValue(''); }}
            >
              <Text style={styles.modalBtnConfirmText}>Confirm</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function PromisePickerModal({ visible, promises, onSelect, onCancel, title }) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={styles.modalOverlay} onPress={onCancel}>
        <Pressable style={styles.modalCard}>
          <View style={styles.modalHandle} />
          <Text style={styles.modalTitle}>{title || 'Choose a promise'}</Text>
          <ScrollView style={{ maxHeight: 340 }} showsVerticalScrollIndicator={false}>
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
          <Pressable style={styles.modalBtnCancel} onPress={onCancel}>
            <Text style={styles.modalBtnCancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function PromiseDetailScreen({ navigation, route }) {
  const { promiseId } = route.params;

  const [promise, setPromise] = useState(null);
  const [allPromises, setAllPromises] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showRaiseTarget, setShowRaiseTarget] = useState(false);
  const [showAddMoney, setShowAddMoney] = useState(false);
  const [showAddMoneyPicker, setShowAddMoneyPicker] = useState(false);
  const [addMoneyAmount, setAddMoneyAmount] = useState(0);
  const [showCashSpend, setShowCashSpend] = useState(false);
  const [showReceiveCash, setShowReceiveCash] = useState(false);
  const [showATM, setShowATM] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      Promise.all([getPromiseById(promiseId), getPromises()]).then(
        ([p, { promises }]) => {
          setPromise(p);
          setAllPromises(promises);
          setLoading(false);
          navigation.setOptions({ title: p.name, headerShown: false });
        }
      );
    }, [promiseId])
  );

  async function refresh() {
    const p = await getPromiseById(promiseId);
    setPromise(p);
    const { promises } = await getPromises();
    setAllPromises(promises);
  }

  async function handleRaiseTarget(newTarget) {
    setShowRaiseTarget(false);
    if (!newTarget || newTarget <= promise.allocated) {
      Alert.alert('Not raised', 'New target must be higher than current target.');
      return;
    }
    await patchPromise(promiseId, { allocated: newTarget });
    refresh();
  }

  async function handleAddMoneySelectSource(sourcePromise) {
    setShowAddMoneyPicker(false);
    if (!sourcePromise) return;
    await patchPromise(promiseId, {
      add_funds: { amount: addMoneyAmount, source_promise_id: sourcePromise.id },
    });
    refresh();
  }

  async function handleActivate() {
    Alert.alert(
      'Activate trip mode?',
      'Expenses paid during the trip will be tagged. You can turn this off anytime.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Activate',
          onPress: async () => {
            await patchPromise(promiseId, { active: true });
            refresh();
          },
        },
      ]
    );
  }

  async function handleLogCashSpend(amount) {
    setShowCashSpend(false);
    if (!amount) return;
    await logCashSpend({ amount, category_promise_id: null });
    refresh();
  }

  async function handleReceiveCash(amount) {
    setShowReceiveCash(false);
    if (!amount) return;
    await receiveCash({ amount });
    refresh();
  }

  async function handleATMWithdrawal(amount) {
    setShowATM(false);
    if (!amount) return;
    await atmWithdrawal({ amount });
    refresh();
    Alert.alert(
      'Added to your wallet',
      'A Review item was also created so you can tag what the cash counted against.'
    );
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

  if (!promise) return null;

  const accent = TYPE_ACCENT[promise.type] || TYPE_ACCENT.flexible;
  const sourcePromises = allPromises.filter(
    p => p.id !== promiseId && (p.type === 'flexible' || p.type === 'fixed') && p.remaining > 0
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Back */}
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </Pressable>

        {/* Hero */}
        <Hero promise={promise} accent={accent} />

        {/* Flexible / Fixed number breakdown */}
        {(promise.type === 'flexible' || promise.type === 'fixed') && (
          <FlexibleFixedBody promise={promise} accent={accent} />
        )}

        {/* Type-specific actions */}
        {promise.type === 'goal' && (
          <GoalBody
            promise={promise}
            accent={accent}
            onRaiseTarget={() => setShowRaiseTarget(true)}
            onAddMoney={() => setShowAddMoney(true)}
            onActivate={handleActivate}
          />
        )}

        {promise.type === 'cash' && (
          <CashBody
            accent={accent}
            onLogSpend={() => setShowCashSpend(true)}
            onReceiveCash={() => setShowReceiveCash(true)}
            onATMWithdrawal={() => setShowATM(true)}
          />
        )}

        {/* Transactions */}
        {promise.transactions && promise.transactions.length > 0 && (
          <View style={styles.txnSection}>
            <Text style={styles.sectionEyebrow}>ACTIVITY</Text>
            <View style={styles.txnList}>
              {promise.transactions.map(txn => (
                <TransactionRow
                  key={txn.id}
                  txn={txn}
                  onPress={() =>
                    navigation.navigate('Recategorize', {
                      transactionId: txn.id,
                      transactionDesc: txn.description,
                      transactionAmount: txn.amount,
                      transactionDirection: txn.direction,
                      currentPromiseId: promise.id,
                      currentPromiseName: promise.name,
                    })
                  }
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Modals */}
      <AmountModal
        visible={showRaiseTarget}
        title="Raise the target"
        subtitle={`Currently ${formatAmt(promise.allocated)}. No money moves — just changes what 100% means.`}
        placeholder={`Higher than ${formatAmt(promise.allocated)}`}
        onConfirm={handleRaiseTarget}
        onCancel={() => setShowRaiseTarget(false)}
      />
      <AmountModal
        visible={showAddMoney}
        title="How much are you adding?"
        subtitle="You'll pick where the money comes from next."
        onConfirm={amount => {
          setShowAddMoney(false);
          setAddMoneyAmount(amount);
          setShowAddMoneyPicker(true);
        }}
        onCancel={() => setShowAddMoney(false)}
      />
      <PromisePickerModal
        visible={showAddMoneyPicker}
        title="Take from which promise?"
        promises={sourcePromises}
        onSelect={handleAddMoneySelectSource}
        onCancel={() => setShowAddMoneyPicker(false)}
      />
      <AmountModal
        visible={showCashSpend}
        title="Cash spend amount"
        onConfirm={handleLogCashSpend}
        onCancel={() => setShowCashSpend(false)}
      />
      <AmountModal
        visible={showReceiveCash}
        title="How much did you receive?"
        onConfirm={handleReceiveCash}
        onCancel={() => setShowReceiveCash(false)}
      />
      <AmountModal
        visible={showATM}
        title="ATM withdrawal amount"
        subtitle="This adds to your wallet balance and creates a review item."
        onConfirm={handleATMWithdrawal}
        onCancel={() => setShowATM(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  content: { paddingBottom: 60 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  backBtn: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtnText: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.inkSoft,
  },

  // Hero
  hero: {
    marginHorizontal: spacing.lg,
    borderRadius: radius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.hairline,
    marginBottom: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  heroIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.bgHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIcon: {
    fontSize: 30,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  liveBadgeText: {
    fontFamily: typography.sansBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  heroName: {
    fontFamily: typography.serifBold,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  heroCycle: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
  },
  heroValueWrap: {
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  heroValue: {
    fontFamily: typography.serifBlack,
    fontSize: 56,
    color: colors.ink,
    letterSpacing: -2,
  },
  heroValueLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 2,
  },
  heroProgressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(245, 241, 234, 0.1)',
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  heroProgressFill: {
    height: '100%',
    borderRadius: 3,
  },

  // Number row (flexible/fixed)
  numbersRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  numberBox: {
    flex: 1,
    alignItems: 'center',
  },
  numberBoxLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 10,
    color: colors.inkMuted,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  numberBoxValue: {
    fontFamily: typography.serifBold,
    fontSize: 20,
    color: colors.ink,
  },
  numberBoxDivider: {
    width: 1,
    backgroundColor: colors.hairline,
    marginHorizontal: spacing.sm,
  },

  // Actions
  actionStack: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionEyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  actionIconText: {
    fontFamily: typography.serifBold,
    fontSize: 18,
  },
  actionLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
  },
  actionSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    marginTop: 2,
  },
  actionArrow: {
    fontSize: 18,
    fontFamily: typography.sansMedium,
    marginLeft: spacing.sm,
  },
  helperNote: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkMuted,
    fontStyle: 'italic',
    lineHeight: 18,
    marginTop: spacing.xs,
  },

  // Active trip strip
  activeStrip: {
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.xs,
  },
  activeStripEyebrow: {
    fontFamily: typography.sansBold,
    fontSize: 10,
    color: colors.ink,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  activeStripText: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.ink,
    lineHeight: 18,
  },

  // Transactions
  txnSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  txnList: {
    gap: spacing.xs,
  },
  txnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  txnLeft: { flex: 1, marginRight: spacing.md },
  txnDesc: {
    fontFamily: typography.sansSemibold,
    fontSize: 14,
    color: colors.ink,
  },
  txnDate: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 2,
  },
  txnSharedPill: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.butterSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  txnSharedText: {
    fontFamily: typography.sansMedium,
    fontSize: 10,
    color: colors.butter,
    letterSpacing: 0.3,
  },
  txnAmount: {
    fontFamily: typography.serifBold,
    fontSize: 16,
    color: colors.ink,
  },

  // Modals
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
    marginBottom: 4,
  },
  modalSub: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  modalAmountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgHigh,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  modalAmountPrefix: {
    fontFamily: typography.serifBold,
    fontSize: 28,
    color: colors.ink,
    marginRight: 4,
  },
  modalAmountInput: {
    flex: 1,
    padding: spacing.md,
    paddingLeft: 0,
    fontFamily: typography.serifBold,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: spacing.sm,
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

  // Picker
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
    fontSize: 18,
    color: colors.inkMuted,
  },
});
