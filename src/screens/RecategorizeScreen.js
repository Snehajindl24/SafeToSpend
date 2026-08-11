// Recategorize — three distinct mechanisms per spec:
//   1. Reassign (move to another promise)
//   2. Category split (divide across 2 promises)
//   3. Shared expense flag (label only, NOT reconciliation)
// Warm dark, editorial, one mode visible at a time.

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Alert,
  SafeAreaView,
  Pressable,
} from 'react-native';
import {
  reassignTransaction,
  splitTransaction,
  shareTransaction,
  getPromises,
} from '../api';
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

const MODE = {
  MOVE: 'move',
  SPLIT: 'split',
  SHARE: 'share',
};

export default function RecategorizeScreen({ navigation, route }) {
  const {
    transactionId,
    transactionDesc,
    transactionAmount,
    transactionDirection,
    currentPromiseId,
    currentPromiseName,
  } = route.params;

  const [mode, setMode] = useState(MODE.MOVE);
  const [promises, setPromises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Split state
  const [splitP1, setSplitP1] = useState(null);
  const [splitP2, setSplitP2] = useState(null);
  const [splitAmt1, setSplitAmt1] = useState('');
  const amt2 = splitP1 ? transactionAmount - Number(splitAmt1.replace(/,/g, '')) : 0;

  // Share state
  const [shareCount, setShareCount] = useState(2);
  const perPerson = Math.round(transactionAmount / shareCount);

  useEffect(() => {
    getPromises().then(({ promises: ps }) => {
      setPromises(ps);
      setLoading(false);
    });
  }, []);

  async function handleReassign(target) {
    setSaving(true);
    try {
      await reassignTransaction(transactionId, { promise_id: target.id });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e.message);
      setSaving(false);
    }
  }

  async function handleSplit() {
    if (!splitP1 || !splitP2) return Alert.alert('Pick both promises first.');
    const a1 = Number(splitAmt1.replace(/,/g, ''));
    if (a1 <= 0 || a1 >= transactionAmount) return Alert.alert('Enter a valid split amount.');

    setSaving(true);
    try {
      await splitTransaction(transactionId, {
        splits: [
          { promise_id: splitP1.id, amount: a1 },
          { promise_id: splitP2.id, amount: transactionAmount - a1 },
        ],
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e.message);
      setSaving(false);
    }
  }

  async function handleShare() {
    setSaving(true);
    try {
      await shareTransaction(transactionId, { split_count: shareCount });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e.message);
      setSaving(false);
    }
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

  const otherPromises = promises.filter(p => p.id !== currentPromiseId);
  const isCredit = transactionDirection === 'credit';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </Pressable>

        {/* Transaction card */}
        <View style={styles.txnCard}>
          <Text style={styles.txnEyebrow}>RECATEGORIZE</Text>
          <Text style={styles.txnDesc}>{transactionDesc}</Text>
          <View style={styles.txnMetaRow}>
            <Text style={[styles.txnAmount, isCredit && { color: colors.sage }]}>
              {isCredit ? '+' : '−'}{formatAmt(transactionAmount)}
            </Text>
            <Text style={styles.txnCurrent}>
              in <Text style={styles.txnCurrentBold}>{currentPromiseName}</Text>
            </Text>
          </View>
        </View>

        {/* Mode tabs */}
        <View style={styles.modeTabs}>
          <ModeTab label="Move to" active={mode === MODE.MOVE} onPress={() => setMode(MODE.MOVE)} />
          <ModeTab label="Split" active={mode === MODE.SPLIT} onPress={() => setMode(MODE.SPLIT)} />
          {!isCredit && (
            <ModeTab label="Shared" active={mode === MODE.SHARE} onPress={() => setMode(MODE.SHARE)} />
          )}
        </View>

        {/* Mode: Move */}
        {mode === MODE.MOVE && (
          <View style={styles.section}>
            <Text style={styles.sectionEyebrow}>MOVE IT TO…</Text>
            <View style={{ gap: spacing.xs }}>
              {otherPromises.map(p => {
                const accent = TYPE_ACCENT[p.type] || TYPE_ACCENT.flexible;
                return (
                  <PressableCard
                    key={p.id}
                    style={[styles.promiseRow, { backgroundColor: accent.soft }]}
                    onPress={() => handleReassign(p)}
                    disabled={saving}
                  >
                    <Text style={styles.promiseIcon}>{p.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.promiseName}>{p.name}</Text>
                      <Text style={styles.promiseBalance}>
                        {formatAmt(p.remaining)} remaining
                      </Text>
                    </View>
                    {saving ? (
                      <ActivityIndicator size="small" color={colors.ink} />
                    ) : (
                      <Text style={styles.promiseArrow}>→</Text>
                    )}
                  </PressableCard>
                );
              })}
            </View>
          </View>
        )}

        {/* Mode: Split */}
        {mode === MODE.SPLIT && (
          <View style={styles.section}>
            <Text style={styles.sectionEyebrow}>SPLIT ACROSS TWO PROMISES</Text>
            <Text style={styles.helperText}>
              Divide {formatAmt(transactionAmount)} however you like.
            </Text>

            <Text style={styles.subLabel}>First promise</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mchips}>
              {promises.map(p => (
                <MiniChip
                  key={p.id}
                  label={`${p.icon} ${p.name}`}
                  selected={splitP1?.id === p.id}
                  onPress={() => setSplitP1(p)}
                />
              ))}
            </ScrollView>

            <Text style={styles.subLabel}>Amount for the first</Text>
            <View style={styles.amountInputWrap}>
              <Text style={styles.amountPrefix}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={splitAmt1}
                onChangeText={setSplitAmt1}
                placeholder="0"
                placeholderTextColor={colors.inkMuted}
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.subLabel}>Second promise</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mchips}>
              {promises.filter(p => p.id !== splitP1?.id).map(p => (
                <MiniChip
                  key={p.id}
                  label={`${p.icon} ${p.name}`}
                  selected={splitP2?.id === p.id}
                  onPress={() => setSplitP2(p)}
                />
              ))}
            </ScrollView>

            <View style={styles.calcCard}>
              <Text style={styles.calcLabel}>
                {splitP2?.name || 'Second promise'} gets
              </Text>
              <Text style={styles.calcValue}>{formatAmt(Math.max(0, amt2))}</Text>
            </View>

            <PressableCard
              style={[
                styles.primaryBtn,
                (!splitP1 || !splitP2 || !splitAmt1) && { opacity: 0.35 },
              ]}
              onPress={handleSplit}
              disabled={saving || !splitP1 || !splitP2 || !splitAmt1}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.primaryText} />
              ) : (
                <Text style={styles.primaryBtnText}>Apply split →</Text>
              )}
            </PressableCard>
          </View>
        )}

        {/* Mode: Share */}
        {mode === MODE.SHARE && (
          <View style={styles.section}>
            <Text style={styles.sectionEyebrow}>MARK AS SHARED</Text>

            <View style={styles.shareNote}>
              <Text style={styles.shareNoteTitle}>This is a label, not reconciliation.</Text>
              <Text style={styles.shareNoteText}>
                We won't wait for the money back. We won't auto-match a credit to it.
                It just tells you: "this was really only my share."
              </Text>
            </View>

            <Text style={styles.subLabel}>How many people (including you)?</Text>
            <View style={styles.stepper}>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => setShareCount(c => Math.max(2, c - 1))}
              >
                <Text style={styles.stepperBtnText}>−</Text>
              </Pressable>
              <Text style={styles.stepperValue}>{shareCount}</Text>
              <Pressable
                style={styles.stepperBtn}
                onPress={() => setShareCount(c => c + 1)}
              >
                <Text style={styles.stepperBtnText}>+</Text>
              </Pressable>
            </View>

            <View style={styles.calcCard}>
              <Text style={styles.calcLabel}>
                {formatAmt(transactionAmount)} ÷ {shareCount}
              </Text>
              <Text style={styles.calcValue}>{formatAmt(perPerson)}</Text>
              <Text style={styles.calcSub}>per person</Text>
            </View>

            <PressableCard
              style={styles.primaryBtn}
              onPress={handleShare}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.primaryText} />
              ) : (
                <Text style={styles.primaryBtnText}>Mark as shared →</Text>
              )}
            </PressableCard>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function ModeTab({ label, active, onPress }) {
  return (
    <Pressable
      style={[styles.modeTab, active && styles.modeTabActive]}
      onPress={onPress}
    >
      <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function MiniChip({ label, selected, onPress }) {
  return (
    <Pressable
      style={[styles.mchip, selected && styles.mchipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.mchipText, selected && styles.mchipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, paddingBottom: 60 },

  backBtn: { paddingBottom: spacing.md },
  backBtnText: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.inkSoft,
  },

  txnCard: {
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    marginBottom: spacing.lg,
  },
  txnEyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  txnDesc: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
  },
  txnMetaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  txnAmount: {
    fontFamily: typography.serifBlack,
    fontSize: 24,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  txnCurrent: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
  },
  txnCurrentBold: {
    fontFamily: typography.sansSemibold,
    color: colors.ink,
  },

  modeTabs: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.lg,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  modeTab: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    borderRadius: radius.full,
  },
  modeTabActive: {
    backgroundColor: colors.ink,
  },
  modeTabText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.inkSoft,
  },
  modeTabTextActive: {
    fontFamily: typography.sansSemibold,
    color: colors.primaryText,
  },

  section: {},
  sectionEyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  helperText: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginBottom: spacing.md,
  },
  subLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 1.5,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },

  promiseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  promiseIcon: {
    fontSize: 24,
    marginRight: spacing.md,
    width: 30,
    textAlign: 'center',
  },
  promiseName: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  promiseBalance: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  promiseArrow: {
    fontFamily: typography.sansMedium,
    fontSize: 18,
    color: colors.inkMuted,
  },

  mchips: {
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  mchip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.bgElevated,
  },
  mchipSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  mchipText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.inkSoft,
  },
  mchipTextSelected: {
    color: colors.primaryText,
  },

  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  amountPrefix: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    padding: spacing.md,
    paddingLeft: 0,
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
  },

  calcCard: {
    backgroundColor: colors.butterSoft,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
  },
  calcLabel: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginBottom: 4,
  },
  calcValue: {
    fontFamily: typography.serifBlack,
    fontSize: 32,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  calcSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 4,
  },

  primaryBtn: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 16,
    color: colors.primaryText,
  },

  shareNote: {
    backgroundColor: colors.coralSoft,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.coral,
  },
  shareNoteTitle: {
    fontFamily: typography.sansBold,
    fontSize: 13,
    color: colors.ink,
    marginBottom: 4,
  },
  shareNoteText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 18,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
    marginVertical: spacing.md,
  },
  stepperBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    backgroundColor: colors.bgElevated,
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
});