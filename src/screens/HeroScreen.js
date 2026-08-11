// Hero — the reveal moment. Full-screen dramatic display of Safe-to-Spend.
// Warm cream bg, giant serif number counts up, then auto-advances to Home.

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  SafeAreaView,
} from 'react-native';
import { getSafeToSpend } from '../api';
import AnimatedNumber from '../components/AnimatedNumber';
import { colors, spacing, typography } from '../theme';

export default function HeroScreen({ navigation }) {
  const [data, setData] = useState(null);
  const eyebrowFade = useRef(new Animated.Value(0)).current;
  const numberFade = useRef(new Animated.Value(0)).current;
  const numberScale = useRef(new Animated.Value(0.85)).current;
  const subFade = useRef(new Animated.Value(0)).current;
  const orbScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let mounted = true;

    // Background orb animation — starts immediately
    Animated.timing(orbScale, {
      toValue: 1,
      duration: 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    getSafeToSpend().then(result => {
      if (!mounted) return;
      setData(result);

      Animated.sequence([
        Animated.timing(eyebrowFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.parallel([
          Animated.timing(numberFade, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.spring(numberScale, {
            toValue: 1,
            damping: 14,
            stiffness: 140,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(subFade, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start(() => {
        // Auto-advance after a moment to breathe
        setTimeout(() => {
          if (mounted) navigation.replace('Main');
        }, 1600);
      });
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (!data) {
    return <View style={styles.container} />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Background sage orb */}
      <Animated.View
        style={[
          styles.orb,
          {
            transform: [{ scale: orbScale }],
            opacity: orbScale.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.6],
            }),
          },
        ]}
      />

      <View style={styles.container}>
        <Animated.Text style={[styles.eyebrow, { opacity: eyebrowFade }]}>
          SAFE TO SPEND TODAY
        </Animated.Text>

        <Animated.View
          style={{
            opacity: numberFade,
            transform: [{ scale: numberScale }],
            alignItems: 'center',
          }}
        >
          <View style={styles.rangeRow}>
            <AnimatedNumber
              value={data.low}
              prefix="₹"
              style={styles.number}
              duration={1100}
            />
            <Text style={styles.dash}>—</Text>
            <AnimatedNumber
              value={data.high}
              prefix="₹"
              style={styles.number}
              duration={1100}
            />
          </View>
        </Animated.View>

        <Animated.View style={{ opacity: subFade, marginTop: spacing.xl }}>
          <View style={styles.pill}>
            <View style={styles.pillDot} />
            <Text style={styles.pillText}>
              Resets in {data.cycle_days_remaining} days
            </Text>
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  orb: {
    position: 'absolute',
    width: 500,
    height: 500,
    borderRadius: 250,
    backgroundColor: colors.sage,
    top: -150,
    alignSelf: 'center',
  },
    eyebrow: {
    fontFamily: typography.sansBold,
    fontSize: 12,
    color: colors.ink,
    letterSpacing: 3,
    marginBottom: spacing.xl,
    opacity: 0.7,
  },
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  number: {
    fontFamily: typography.serifBlack,
    fontSize: 64,
    color: colors.ink,
    letterSpacing: -2,
  },
  dash: {
    fontFamily: typography.serif,
    fontSize: 48,
    color: colors.inkSoft,
    marginHorizontal: spacing.md,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.sageDeep,
    marginRight: spacing.sm,
  },
  subLabel: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
  },
  pillText: {
    fontFamily: typography.sansMedium,
    fontSize: 13,
    color: colors.inkSoft,
    letterSpacing: 0.3,
  },
});