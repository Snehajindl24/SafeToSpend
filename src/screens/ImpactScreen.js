// Impact — fixed-amount QR payment. The moment of truth.
// Full-bleed status color, huge amount, before/after clarity, big pay handoff.

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Linking,
  Platform,
  ScrollView,
  SafeAreaView,
  Animated,
  Pressable,
  Easing,
} from 'react-native';
import { createPendingPayment, confirmPayment } from '../api';
import AnimatedNumber from '../components/AnimatedNumber';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius, shadows } from '../theme';

function formatAmt(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

// ─── Impact status ring ───────────────────────────────────────────────────────
function StatusRing({ impact }) {
  const { before, after } = impact;
  const overBudget = impact.over_budget;

  let accent = colors.sage;
  let soft = colors.sageSoft;
  let deep = colors.sageDeep;
  let mood = 'you have room';

  const ratioAfter = before > 0 ? after / before : 1;

  if (overBudget) {
    accent = colors.coral;
    soft = colors.coralSoft;
    deep = colors.coralDeep;
    mood = 'this pushes you over';
  } else if (ratioAfter < 0.3) {
    accent = colors.butter;
    soft = colors.butterSoft;
    deep = colors.butterDeep;
    mood = 'this leaves you thin';
  }

  return { accent, soft, deep, mood };
}

export default function ImpactScreen({ navigation, route }) {
  const { merchant_name, merchant_vpa, amount } = route.params || {};
  const [impactData, setImpactData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  const contentFade = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.9)).current;
  const barProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    createPendingPayment({
      amount,
      merchant_vpa,
      source: 'qr_fixed',
    }).then(data => {
      setImpactData(data);
      setLoading(false);

      Animated.parallel([
        Animated.timing(contentFade, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(heroScale, {
          toValue: 1,
          damping: 14,
          stiffness: 140,
          useNativeDriver: true,
        }),
      ]).start();

      const { before, after } = data.impact;
      const before_pct = before > 0 ? Math.min(1, (before) / (before + amount)) : 0;
      const after_pct = before > 0 ? Math.max(0, (Math.max(0, after)) / (before + amount)) : 0;

      Animated.timing(barProgress, {
        toValue: after_pct,
        duration: 900,
        delay: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    });
  }, []);

        async function handlePay(appName) {
    if (!impactData) return;
    setConfirming(true);

    // Only deep-link on native (iOS/Android). On web, upi:// opens a blank tab.
    if (Platform.OS !== 'web') {
      try {
        const upiUrl = `upi://pay?pa=${merchant_vpa}&pn=${encodeURIComponent(merchant_name)}&am=${amount}&cu=INR`;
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
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.ink} />
          <Text style={styles.loaderText}>Reading the impact…</Text>
        </View>
      </SafeAreaView>
    );
  }

  const status = StatusRing({ impact: impactData.impact });
  const { impact, predicted_promise_name } = impactData;

  return (
        <SafeAreaView style={styles.safe}>
       <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={true}
      >
        <Animated.View style={{ opacity: contentFade }}>
          {/* Merchant */}
          <View style={styles.merchantWrap}>
            <View style={[styles.merchantIcon, { backgroundColor: status.soft }]}>
              <Text style={[styles.merchantIconText, { color: status.accent }]}>
                {merchant_name?.charAt(0) || '?'}
              </Text>
            </View>
            <Text style={styles.merchantName}>{merchant_name}</Text>
            <Text style={styles.merchantVpa}>{merchant_vpa}</Text>
          </View>

          {/* Amount hero */}
          <Animated.View
            style={[
              styles.amountHero,
              { transform: [{ scale: heroScale }] },
            ]}
          >
            <Text style={styles.amountLabel}>YOU'RE ABOUT TO PAY</Text>
            <AnimatedNumber
              value={amount}
              prefix="₹"
              style={styles.amountValue}
              duration={800}
            />
          </Animated.View>

          {/* Impact card */}
          <View style={[styles.impactCard, { backgroundColor: status.soft, borderColor: colors.hairline }]}>
            <Text style={[styles.impactMood, { color: status.accent }]}>
              {status.mood.toUpperCase()}
            </Text>
            <Text style={styles.impactHeadline}>
              This comes out of{'\n'}
              <Text style={styles.impactHeadlineAccent}>{predicted_promise_name}</Text>.
            </Text>

            {/* Won't affect chips */}
            {impact.wont_affect?.length > 0 && (
              <View style={styles.wontAffectRow}>
                <Text style={styles.wontAffectLabel}>Won't touch:</Text>
                <View style={styles.wontAffectChips}>
                  {impact.wont_affect.map(name => (
                    <View key={name} style={styles.wontChip}>
                      <Text style={styles.wontChipText}>{name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Before/After */}
            <View style={styles.baWrap}>
              <View style={styles.baBox}>
                <Text style={styles.baLabel}>BEFORE</Text>
                <Text style={styles.baValue}>{formatAmt(impact.before)}</Text>
              </View>
              <View style={styles.baArrow}>
                <Text style={[styles.baArrowText, { color: status.accent }]}>→</Text>
              </View>
              <View style={styles.baBox}>
                <Text style={styles.baLabel}>AFTER</Text>
                <Text style={[styles.baValue, impact.over_budget && { color: colors.coral }]}>
                  {formatAmt(Math.max(0, impact.after))}
                </Text>
              </View>
            </View>

            {/* Progress bar */}
            <View style={styles.progressWrap}>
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
              {impact.cycle_days_remaining != null && (
                <Text style={styles.progressNote}>
                  {predicted_promise_name} resets in {impact.cycle_days_remaining} days
                </Text>
              )}
            </View>
          </View>

          {/* Pay app buttons */}
          <Text style={styles.payViaLabel}>PAY VIA</Text>
          <View style={styles.payBtns}>
            {[
              { name: 'Google Pay', color: '#4285F4' },
              { name: 'PhonePe', color: '#5F259F' },
              { name: 'Paytm', color: '#00BAF2' },
            ].map(app => (
              <PressableCard
                key={app.name}
                style={styles.payBtn}
                onPress={() => handlePay(app.name)}
                disabled={confirming}
              >
                <View style={[styles.payBtnDot, { backgroundColor: app.color }]} />
                <Text style={styles.payBtnText}>{app.name}</Text>
                <Text style={styles.payBtnArrow}>↗</Text>
              </PressableCard>
            ))}
          </View>

          {confirming && (
            <View style={styles.confirmingWrap}>
              <ActivityIndicator size="small" color={colors.ink} />
              <Text style={styles.confirmingText}>Handing off to your UPI app…</Text>
            </View>
          )}

          <Text style={styles.footNote}>
            Arro never touches your UPI PIN. Payment happens in your bank app.
          </Text>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflowY: 'auto', overflowX: 'hidden' },
    content: { padding: spacing.lg, paddingBottom: 100 },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loaderText: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: spacing.md,
  },

  // Merchant
  merchantWrap: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  merchantIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  merchantIconText: {
    fontFamily: typography.serifBold,
    fontSize: 26,
  },
  merchantName: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  merchantVpa: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkMuted,
    marginTop: 4,
  },

  // Amount hero
  amountHero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  amountLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.sm,
  },
  amountValue: {
    fontFamily: typography.serifBlack,
    fontSize: 64,
    color: colors.ink,
    letterSpacing: -2.5,
  },

  // Impact card
  impactCard: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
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

  wontAffectRow: {
    marginBottom: spacing.lg,
  },
  wontAffectLabel: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginBottom: spacing.xs,
  },
  wontAffectChips: {
    flexDirection: 'row',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  wontChip: {
    backgroundColor: colors.bgHigh,
    borderRadius: 999,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
  },
  wontChipText: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    color: colors.inkSoft,
  },

  baWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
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
    paddingHorizontal: spacing.md,
  },
  baArrowText: {
    fontFamily: typography.serifBold,
    fontSize: 24,
  },

  progressWrap: {},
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

  // Pay via
  payViaLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  payBtns: {
    gap: spacing.sm,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  payBtnDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.md,
  },
  payBtnText: {
    flex: 1,
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  payBtnArrow: {
    fontFamily: typography.sansMedium,
    fontSize: 16,
    color: colors.inkSoft,
  },

  confirmingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  confirmingText: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginLeft: spacing.sm,
  },

  footNote: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
    fontStyle: 'italic',
    lineHeight: 16,
  },
});