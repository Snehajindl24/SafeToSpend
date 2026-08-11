// Home — Netflix-warm-dark editorial.
// Time-aware greeting, mood-ring Safe-to-Spend hero, burn rate insight,
// upcoming bill card, horizontal promise rail, streak moment, big pay CTAs.
// Everything springs, everything breathes.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Pressable,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { getSafeToSpend, getPromises, patchUser } from '../api';
import AnimatedNumber from '../components/AnimatedNumber';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius, shadows, getStatusAccent } from '../theme';

const { width: SCREEN_W } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// Utility: time-aware greeting
// ─────────────────────────────────────────────────────────────────────────────
function useGreeting() {
  const hour = new Date().getHours();
  if (hour < 5) return 'Still up';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Winding down';
}

// ─────────────────────────────────────────────────────────────────────────────
// Utility: compute risk state from Safe-to-Spend data
// ─────────────────────────────────────────────────────────────────────────────
function computeRisk(data) {
  if (!data) return 'safe';
  const { low, breakdown } = data;
  const pool = breakdown?.discretionary_pool || 1;
  const ratio = low / pool;
  if (ratio < 0.25) return 'tight';
  if (ratio < 0.55) return 'caution';
  return 'safe';
}

// ─────────────────────────────────────────────────────────────────────────────
// Utility: burn rate insight (feels smart, not creepy)
// ─────────────────────────────────────────────────────────────────────────────
function computeBurnRate(promises) {
  const flex = promises.filter(p => p.type === 'flexible');
  const spent = flex.reduce((s, p) => s + (p.allocated - p.remaining), 0);
  const daysElapsed = Math.max(1, 30 - (flex[0]?.cycle_days_remaining || 18));
  const perDay = Math.round(spent / daysElapsed);
  const remaining = flex.reduce((s, p) => s + p.remaining, 0);
  const daysLeft = flex[0]?.cycle_days_remaining || 18;
  const projected = Math.max(0, remaining - (perDay * daysLeft));
  return { perDay, projected, daysLeft };
}

// ─────────────────────────────────────────────────────────────────────────────
// Hero: Safe-to-Spend with mood ring
// ─────────────────────────────────────────────────────────────────────────────
function SafeToSpendHero({ data, risk, onExpand, expanded }) {
  const accent = getStatusAccent(risk);
  const ringPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Gentle pulse on the ring — always breathing
    Animated.loop(
      Animated.sequence([
        Animated.timing(ringPulse, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(ringPulse, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const ringScale = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const ringOpacity = ringPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.6],
  });

  return (
    <View style={styles.heroWrap}>
      {/* Ambient glow ring */}
      <Animated.View
        style={[
          styles.heroGlow,
          {
            backgroundColor: accent.color,
            transform: [{ scale: ringScale }],
            opacity: ringOpacity,
          },
        ]}
      />

      <Pressable onPress={onExpand} style={styles.heroPress}>
        <Text style={styles.heroEyebrow}>{accent.label.toUpperCase()}</Text>

        <View style={styles.heroRange}>
          <AnimatedNumber
            value={data.low}
            prefix="₹"
            style={[styles.heroNumber, { color: colors.ink }]}
            duration={1000}
          />
          <Text style={styles.heroDash}>—</Text>
          <AnimatedNumber
            value={data.high}
            prefix="₹"
            style={[styles.heroNumber, { color: colors.ink }]}
            duration={1000}
          />
        </View>

        <View style={styles.heroFootRow}>
          <View style={[styles.heroDot, { backgroundColor: accent.color }]} />
          <Text style={styles.heroFoot}>
            Resets in {data.cycle_days_remaining} days · tap for the math
          </Text>
        </View>
      </Pressable>

      {expanded && (
        <View style={styles.heroBreakdown}>
          <BreakdownRow
            label="Discretionary pool"
            value={`₹${data.breakdown.discretionary_pool.toLocaleString('en-IN')}`}
          />
          <BreakdownRow
            label={`${data.breakdown.upcoming_bill.name} due in ${data.breakdown.upcoming_bill.due_in_days}d`}
            value={`− ₹${data.breakdown.upcoming_bill.amount.toLocaleString('en-IN')}`}
            deduct
          />
          <BreakdownRow
            label="Buffer margin"
            value={`− ₹${data.breakdown.margin.toLocaleString('en-IN')}`}
            deduct
          />
          <View style={styles.heroBreakdownNote}>
            <Text style={styles.heroBreakdownNoteText}>
              Rent and Emergency are locked. They don't touch this number.
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

function BreakdownRow({ label, value, deduct }) {
  return (
    <View style={styles.breakdownRow}>
      <Text style={styles.breakdownLabel}>{label}</Text>
      <Text style={[styles.breakdownValue, deduct && { color: colors.coral }]}>
        {value}
      </Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Insight strip: burn rate + predictive projection
// ─────────────────────────────────────────────────────────────────────────────
function InsightStrip({ burnRate }) {
  const { perDay, projected, daysLeft } = burnRate;
  const willHaveLeftover = projected > 0;
  return (
    <View style={styles.insightWrap}>
      <View style={styles.insightIcon}>
        <Text style={styles.insightIconText}>◐</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.insightText}>
          You're spending{' '}
          <Text style={styles.insightAccent}>₹{perDay}/day</Text> this cycle.
        </Text>
        <Text style={styles.insightSub}>
          {willHaveLeftover
            ? `At this pace you'll end with ₹${projected.toLocaleString('en-IN')} to spare in ${daysLeft} days.`
            : `At this pace you'll run out ${Math.abs(Math.round(projected / perDay))} days early. Ease off.`}
        </Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Upcoming bill card — emotionally weighted, not a list row
// ─────────────────────────────────────────────────────────────────────────────
function UpcomingBillCard({ bill }) {
  if (!bill) return null;
  const urgent = bill.due_in_days <= 7;
  return (
    <View style={[styles.billCard, urgent && styles.billCardUrgent]}>
      <View style={styles.billHeader}>
        <Text style={styles.billEyebrow}>UPCOMING</Text>
        <View style={[styles.billBadge, urgent && styles.billBadgeUrgent]}>
          <Text style={[styles.billBadgeText, urgent && { color: colors.coral }]}>
            in {bill.due_in_days}d
          </Text>
        </View>
      </View>
      <Text style={styles.billName}>{bill.name}</Text>
      <View style={styles.billFoot}>
        <Text style={styles.billAmount}>
          ₹{bill.amount.toLocaleString('en-IN')}
        </Text>
        <Text style={styles.billNote}>already locked</Text>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Trip active banner — full-width, lavender, warm
// ─────────────────────────────────────────────────────────────────────────────
function TripBanner({ trip }) {
  if (!trip) return null;
  return (
    <View style={styles.tripBanner}>
      <View style={styles.tripBannerLeft}>
        <Text style={styles.tripBannerIcon}>{trip.icon}</Text>
        <View>
          <Text style={styles.tripBannerTitle}>{trip.name} is live</Text>
          <Text style={styles.tripBannerSub}>
            Expenses will be tagged to this trip
          </Text>
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Promise poster card — vertical, colored, Netflix-style
// ─────────────────────────────────────────────────────────────────────────────
function PromisePoster({ promise, onPress }) {
  const { name, icon, type, allocated, remaining } = promise;

  // Color by type
  let accentColor = colors.sky;
  let softColor = colors.skySoft;
  if (type === 'flexible') { accentColor = colors.sky; softColor = colors.skySoft; }
  if (type === 'fixed')    { accentColor = colors.lavender; softColor = colors.lavenderSoft; }
  if (type === 'goal')     { accentColor = colors.sage; softColor = colors.sageSoft; }
  if (type === 'cash')     { accentColor = colors.butter; softColor = colors.butterSoft; }

  let displayValue, displayLabel, progressPct;
  if (type === 'goal') {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    displayValue = `${Math.round(progressPct * 100)}%`;
    displayLabel = 'funded';
  } else if (type === 'cash') {
    displayValue = `₹${remaining.toLocaleString('en-IN')}`;
    displayLabel = 'in wallet';
    progressPct = 1;
  } else {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    displayValue = `₹${remaining.toLocaleString('en-IN')}`;
    displayLabel = remaining <= 0 ? 'over budget' : 'left';
  }

  return (
    <PressableCard
      style={[styles.poster, { backgroundColor: softColor }]}
      onPress={onPress}
    >
      <View style={styles.posterTop}>
        <Text style={styles.posterIcon}>{icon}</Text>
        {promise.trip_active && (
          <View style={styles.posterLiveDot}>
            <View style={[styles.posterLiveDotInner, { backgroundColor: accentColor }]} />
          </View>
        )}
      </View>

      <View>
        <Text style={styles.posterName}>{name}</Text>
        {type !== 'cash' && type !== 'goal' && promise.cycle_days_remaining != null && (
          <Text style={styles.posterCycle}>
            {promise.cycle_days_remaining}d to reset
          </Text>
        )}
      </View>

      <View>
        <Text style={[styles.posterValue, { color: colors.ink }]}>{displayValue}</Text>
        <Text style={styles.posterLabel}>{displayLabel}</Text>
        <View style={styles.posterProgressTrack}>
          <View
            style={[
              styles.posterProgressFill,
              {
                width: `${Math.min(100, Math.max(4, progressPct * 100))}%`,
                backgroundColor: accentColor,
              },
            ]}
          />
        </View>
      </View>
    </PressableCard>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pay CTAs — the two entry points, big and confident
// ─────────────────────────────────────────────────────────────────────────────
function PayCTAs({ onScan, onUpiId }) {
  return (
    <View style={styles.ctaWrap}>
      <PressableCard style={styles.ctaScan} onPress={onScan}>
        <View style={styles.ctaScanIconWrap}>
          <Text style={styles.ctaScanIcon}>⌖</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.ctaScanTitle}>Scan a QR</Text>
          <Text style={styles.ctaScanSub}>See the impact before you pay</Text>
        </View>
        <Text style={styles.ctaArrow}>→</Text>
      </PressableCard>

      <PressableCard style={styles.ctaUpi} onPress={onUpiId}>
        <Text style={styles.ctaUpiText}>Pay by UPI ID</Text>
        <Text style={styles.ctaArrow}>→</Text>
      </PressableCard>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Home Screen
// ─────────────────────────────────────────────────────────────────────────────
export default function HomeScreen({ navigation }) {
  const [stsData, setStsData] = useState(null);
  const [promises, setPromises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tripActive, setTripActive] = useState(null);
  const [heroExpanded, setHeroExpanded] = useState(false);

  const contentFade = useRef(new Animated.Value(0)).current;

  async function load() {
    try {
      const [sts, pData] = await Promise.all([getSafeToSpend(), getPromises()]);
      setStsData(sts);
      setPromises(pData.promises);
      const trip = pData.promises.find(p => p.type === 'goal' && p.trip_active);
      setTripActive(trip || null);
    } catch (e) {
      console.error('HomeScreen load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
      Animated.timing(contentFade, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }

  useFocusEffect(
    useCallback(() => {
      contentFade.setValue(0);
      load();
    }, [])
  );

  function onRefresh() {
    setRefreshing(true);
    load();
  }

  const greeting = useGreeting();
  const risk = computeRisk(stsData);
  const burnRate = promises.length > 0 ? computeBurnRate(promises) : null;
  const posterPromises = promises.filter(p => p.type !== 'cash').slice(0, 6);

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
      <Animated.View style={{ flex: 1, opacity: contentFade }}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.ink}
              colors={[colors.ink]}
            />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.name}>Arjun</Text>
            </View>
            <Pressable
              onPress={() => navigation.navigate('Profile')}
              style={({ pressed }) => [
                styles.avatar,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={styles.avatarText}>AM</Text>
            </Pressable>
          </View>

          {/* Trip banner */}
          <TripBanner trip={tripActive} />

          {/* Hero: Safe-to-Spend */}
          <SafeToSpendHero
            data={stsData}
            risk={risk}
            expanded={heroExpanded}
            onExpand={() => setHeroExpanded(e => !e)}
          />

          {/* Insight: burn rate */}
          {burnRate && <InsightStrip burnRate={burnRate} />}

          {/* Upcoming bill */}
          {stsData?.breakdown?.upcoming_bill && (
            <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
              <UpcomingBillCard bill={stsData.breakdown.upcoming_bill} />
            </View>
          )}

          {/* Promises rail — horizontal, Netflix-style */}
          <View style={styles.railHeader}>
            <Text style={styles.railTitle}>What you've promised yourself</Text>
            <Pressable onPress={() => navigation.navigate('Promises')}>
              <Text style={styles.railLink}>See all</Text>
            </Pressable>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.rail}
            decelerationRate="fast"
            snapToInterval={172}
            snapToAlignment="start"
          >
            {posterPromises.map(p => (
              <PromisePoster
                key={p.id}
                promise={p}
                onPress={() =>
                  navigation.navigate('PromiseDetail', { promiseId: p.id })
                }
              />
            ))}
          </ScrollView>

          {/* Pay CTAs */}
          <View style={styles.ctaSection}>
            <Text style={styles.ctaSectionTitle}>Ready to pay something?</Text>
            <PayCTAs
              onScan={() => navigation.navigate('Scanning', { mode: 'qr' })}
              onUpiId={() =>
                navigation.navigate('ImpactOpen', { source: 'upi_id' })
              }
            />
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { paddingBottom: 40 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  greeting: {
    fontFamily: typography.sans,
    fontSize: 15,
    color: colors.inkSoft,
  },
  name: {
    fontFamily: typography.serifBold,
    fontSize: 28,
    color: colors.ink,
    marginTop: 2,
    letterSpacing: -0.5,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: typography.sansSemibold,
    fontSize: 13,
    color: colors.ink,
    letterSpacing: 0.5,
  },

  // Hero
  heroWrap: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: radius.xl,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
    position: 'relative',
  },
  heroGlow: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    top: -160,
    right: -80,
  },
  heroPress: {
    padding: spacing.xl,
  },
    heroEyebrow: {
    fontFamily: typography.sansBold,
    fontSize: 11,
    color: colors.ink,
    letterSpacing: 2,
    marginBottom: spacing.md,
    opacity: 0.75,
  },
  heroRange: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
  },
  heroNumber: {
    fontFamily: typography.serifBlack,
    fontSize: 48,
    letterSpacing: -1.5,
    color: colors.ink,
  },
  heroDash: {
    fontFamily: typography.serif,
    fontSize: 32,
    color: colors.inkMuted,
    marginHorizontal: spacing.sm,
  },
  heroFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.sm,
  },
  heroFoot: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
  },

  // Hero breakdown
  heroBreakdown: {
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  breakdownLabel: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    flex: 1,
  },
  breakdownValue: {
    fontFamily: typography.sansSemibold,
    fontSize: 13,
    color: colors.ink,
  },
  heroBreakdownNote: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  heroBreakdownNoteText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkMuted,
    lineHeight: 18,
    fontStyle: 'italic',
  },

  // Insight strip
  insightWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sageSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  insightIconText: {
    fontSize: 18,
    color: colors.sage,
  },
  insightText: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.ink,
    lineHeight: 20,
  },
  insightAccent: {
    fontFamily: typography.sansBold,
    color: colors.ink,
  },
  insightSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 16,
    marginTop: 2,
  },

  // Upcoming bill card
  billCard: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.lavenderSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  billCardUrgent: {
    backgroundColor: colors.coralSoft,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  billEyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 10,
    color: colors.inkMuted,
    letterSpacing: 2,
  },
  billBadge: {
    backgroundColor: colors.bgHigh,
    borderRadius: 999,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  billBadgeUrgent: {
    backgroundColor: colors.bgHigh,
  },
  billBadgeText: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.lavender,
    letterSpacing: 0.4,
  },
  billName: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  billFoot: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  billAmount: {
    fontFamily: typography.serifBlack,
    fontSize: 24,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  billNote: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    fontStyle: 'italic',
  },

  // Trip banner
  tripBanner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.lavenderSoft,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  tripBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tripBannerIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  tripBannerTitle: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  tripBannerSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },

  // Rail
  railHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  railTitle: {
    fontFamily: typography.serifBold,
    fontSize: 18,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  railLink: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.butter,
  },
  rail: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },

  // Poster card
  poster: {
    width: 156,
    height: 200,
    borderRadius: radius.lg,
    padding: spacing.md,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  posterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  posterIcon: {
    fontSize: 26,
  },
  posterLiveDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.bgHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterLiveDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  posterName: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  posterCycle: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
  posterValue: {
    fontFamily: typography.serifBlack,
    fontSize: 22,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  posterLabel: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  posterProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(245, 241, 234, 0.08)',
    overflow: 'hidden',
  },
  posterProgressFill: {
    height: '100%',
    borderRadius: 2,
  },

  // CTA section
  ctaSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  ctaSectionTitle: {
    fontFamily: typography.serifBold,
    fontSize: 18,
    color: colors.ink,
    letterSpacing: -0.3,
    marginBottom: spacing.md,
  },
  ctaWrap: {
    gap: spacing.sm,
  },
  ctaScan: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.ink,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
  },
  ctaScanIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245, 241, 234, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  ctaScanIcon: {
    fontSize: 22,
    color: colors.ink === colors.primaryText ? colors.ink : colors.primaryText,
  },
  ctaScanTitle: {
    fontFamily: typography.sansSemibold,
    fontSize: 16,
    color: colors.primaryText,
  },
  ctaScanSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: 'rgba(18, 16, 14, 0.7)',
    marginTop: 2,
  },
  ctaArrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 20,
    color: colors.primaryText,
  },
  ctaUpi: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.bgElevated,
    borderRadius: radius.lg,
    padding: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  ctaUpiText: {
    fontFamily: typography.sansSemibold,
    fontSize: 16,
    color: colors.ink,
  },
});