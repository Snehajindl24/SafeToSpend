// Impact-Open — open-amount QR or direct pay-to-UPI-ID.
// User types name/VPA/amount, hits "Check impact", sees the same drama
// as fixed-amount Impact, then pays. Warm dark, editorial, calm.

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  platform,
  ScrollView,
  ActivityIndicator,
  Linking,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Easing,
  Pressable,
} from 'react-native';
import { createPendingPayment, confirmPayment } from '../api';
import AnimatedNumber from '../components/AnimatedNumber';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

function statusForImpact(impact) {
  if (!impact) return { accent: colors.sage, soft: colors.sageSoft, mood: '' };
  const ratioAfter = impact.before > 0 ? impact.after / impact.before : 1;
  if (impact.over_budget) {
    return { accent: colors.coral, soft: colors.coralSoft, mood: 'THIS PUSHES YOU OVER' };
  }
  if (ratioAfter < 0.3) {
    return { accent: colors.butter, soft: colors.butterSoft, mood: 'THIS LEAVES YOU THIN' };
  }
  return { accent: colors.sage, soft: colors.sageSoft, mood: 'YOU HAVE ROOM' };
}

export default function ImpactOpenScreen({ navigation, route }) {
  const {
    merchant_name: prefillName = '',
    merchant_vpa: prefillVpa = '',
    source = 'upi_id',
  } = route.params || {};

  const [name, setName] = useState(prefillName);
  const [vpa, setVpa] = useState(prefillVpa);
  const [amountStr, setAmountStr] = useState('');
  const [checking, setChecking] = useState(false);
  const [impactData, setImpactData] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const impactFade = useRef(new Animated.Value(0)).current;
  const impactScale = useRef(new Animated.Value(0.94)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  const amount = Number(amountStr.replace(/,/g, ''));
  const canCheck = amount > 0 && (name || vpa);

  async function handleCheckImpact() {
    if (!canCheck) return;
    setChecking(true);
    setImpactData(null);
    impactFade.setValue(0);
    impactScale.setValue(0.94);
    barProgress.setValue(0);

    try {
      const data = await createPendingPayment({
        amount,
        merchant_vpa: vpa || name,
        source,
      });
      setImpactData(data);

      Animated.parallel([
        Animated.timing(impactFade, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
        Animated.spring(impactScale, {
          toValue: 1,
          damping: 14,
          stiffness: 160,
          useNativeDriver: true,
        }),
      ]).start();

      const { before, after } = data.impact;
      const after_pct = before > 0 ? Math.max(0, Math.max(0, after) / (before + amount)) : 0;
      Animated.timing(barProgress, {
        toValue: after_pct,
        duration: 800,
        delay: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    } finally {
      setChecking(false);
    }
  }

        async function handlePay() {
    if (!impactData) return;
    setConfirming(true);

    if (Platform.OS !== 'web') {
      try {
        const upiUrl = `upi://pay?pa=${vpa}&pn=${encodeURIComponent(name)}&am=${amountStr}&cu=INR`;
        Linking.openURL(upiUrl);
      } catch (e) {}
    }

    await new Promise(resolve => setTimeout(resolve, 500));

    try {
      await confirmPayment(impactData.payment_id);
    } catch (e) {
      console.error('confirmPayment failed', e);
    }

    navigation.replace('Confirming', { fromPayment: true });
  }

  const status = statusForImpact(impactData?.impact);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <Text style={styles.eyebrow}>
            {source === 'upi_id' ? 'PAY BY UPI ID' : 'ENTER PAYMENT DETAILS'}
          </Text>
          <Text style={styles.headline}>
            Who are you{'\n'}
            <Text style={styles.headlineAccent}>paying?</Text>
          </Text>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>
                {source === 'upi_id' ? 'Name' : 'Merchant name'}
              </Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. Rahul S."
                placeholderTextColor={colors.inkMuted}
                autoCapitalize="words"
              />
            </View>

            {source === 'upi_id' && (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>UPI ID</Text>
                <TextInput
                  style={styles.input}
                  value={vpa}
                  onChangeText={setVpa}
                  placeholder="e.g. rahul@okaxis"
                  placeholderTextColor={colors.inkMuted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>
            )}

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Amount</Text>
              <View style={styles.amountInputWrap}>
                <Text style={styles.amountPrefix}>₹</Text>
                <TextInput
                  style={styles.amountInput}
                  value={amountStr}
                  onChangeText={setAmountStr}
                  placeholder="0"
                  placeholderTextColor={colors.inkMuted}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Check impact CTA */}
          <PressableCard
            style={[
              styles.checkBtn,
              !canCheck && { opacity: 0.35 },
            ]}
            onPress={handleCheckImpact}
            disabled={!canCheck || checking}
          >
            {checking ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <Text style={styles.checkBtnText}>
                Check the impact →
              </Text>
            )}
          </PressableCard>

          {/* Impact card — animates in */}
          {impactData && (
            <Animated.View
              style={[
                styles.impactSection,
                {
                  opacity: impactFade,
                  transform: [{ scale: impactScale }],
                },
              ]}
            >
              <View style={[styles.impactCard, { backgroundColor: status.soft }]}>
                <Text style={[styles.impactMood, { color: status.accent }]}>
                  {status.mood}
                </Text>
                <Text style={styles.impactHeadline}>
                  Comes out of{'\n'}
                  <Text style={styles.impactHeadlineAccent}>
                    {impactData.predicted_promise_name}
                  </Text>
                  .
                </Text>

                <View style={styles.baWrap}>
                  <View style={styles.baBox}>
                    <Text style={styles.baLabel}>BEFORE</Text>
                    <Text style={styles.baValue}>
                      {formatAmt(impactData.impact.before)}
                    </Text>
                  </View>
                  <Text style={[styles.baArrow, { color: status.accent }]}>→</Text>
                  <View style={styles.baBox}>
                    <Text style={styles.baLabel}>AFTER</Text>
                    <Text
                      style={[
                        styles.baValue,
                        impactData.impact.over_budget && { color: colors.coral },
                      ]}
                    >
                      {formatAmt(Math.max(0, impactData.impact.after))}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressTrack}>
                  <Animated.View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: status.accent,
                        width: barProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: ['0%', '100%'],
                        }),
                      },
                    ]}
                  />
                </View>

                {impactData.impact.cycle_days_remaining != null && (
                  <Text style={styles.progressNote}>
                    {impactData.predicted_promise_name} resets in{' '}
                    {impactData.impact.cycle_days_remaining} days
                  </Text>
                )}
              </View>

              <PressableCard
                style={styles.payBtn}
                onPress={handlePay}
                disabled={confirming}
              >
                {confirming ? (
                  <ActivityIndicator size="small" color={colors.primaryText} />
                ) : (
                  <>
                    <Text style={styles.payBtnText}>Pay {formatAmt(amount)}</Text>
                    <Text style={styles.payBtnArrow}>→</Text>
                  </>
                )}
              </PressableCard>

              <Text style={styles.footNote}>
                Arro hands off to your UPI app. Your PIN never touches us.
              </Text>
            </Animated.View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  content: { padding: spacing.lg, paddingBottom: 60 },

  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.sm,
  },
  headline: {
    fontFamily: typography.serif,
    fontSize: 32,
    color: colors.ink,
    lineHeight: 40,
    marginBottom: spacing.xl,
    letterSpacing: -0.5,
  },
  headlineAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
    color: colors.butter,
  },

  form: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  field: {},
  fieldLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: typography.sans,
    fontSize: 16,
    color: colors.ink,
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
    fontSize: 24,
    color: colors.ink,
    marginRight: spacing.xs,
  },
  amountInput: {
    flex: 1,
    padding: spacing.md,
    paddingLeft: 0,
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    letterSpacing: -0.5,
  },

  checkBtn: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 16,
    color: colors.primaryText,
    letterSpacing: 0.2,
  },

  impactSection: {
    marginTop: spacing.xl,
  },
  impactCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  impactMood: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    letterSpacing: 2,
    marginBottom: spacing.sm,
  },
  impactHeadline: {
    fontFamily: typography.serif,
    fontSize: 22,
    color: colors.ink,
    lineHeight: 30,
    marginBottom: spacing.lg,
  },
  impactHeadlineAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
  },

  baWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  baBox: {
    flex: 1,
    alignItems: 'center',
  },
  baLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 10,
    color: colors.inkMuted,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  baValue: {
    fontFamily: typography.serifBlack,
    fontSize: 26,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  baArrow: {
    fontFamily: typography.serifBold,
    fontSize: 24,
    paddingHorizontal: spacing.md,
  },

  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.bgHigh,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressNote: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    textAlign: 'right',
  },

  payBtn: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingVertical: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  payBtnText: {
    fontFamily: typography.sansBold,
    fontSize: 17,
    color: colors.primaryText,
    letterSpacing: 0.2,
  },
  payBtnArrow: {
    fontFamily: typography.sansBold,
    fontSize: 18,
    color: colors.primaryText,
  },

  footNote: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
    fontStyle: 'italic',
    lineHeight: 16,
  },
});