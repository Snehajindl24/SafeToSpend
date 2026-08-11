// Scanning — the moment between tapping "scan" and seeing impact.
// Faux QR frame with animated scan line, ambient sage glow. Brief, cinematic.

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
  Easing,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';

const MOCK_QR_FIXED = {
  merchant_name: "Rahul's Café",
  merchant_vpa: 'rahulcafe@okicici',
  amount: 520,
  mode: 'fixed',
};

export default function ScanningScreen({ navigation, route }) {
  const mode = route.params?.mode || 'qr';
  const scanLine = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;
  const cornerFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Corners fade in
    Animated.timing(cornerFade, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();

    // Scan line loops
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scanLine, {
          toValue: 0,
          duration: 1400,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Glow breathes
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    const timer = setTimeout(() => {
      if (mode === 'qr') {
        navigation.replace('Impact', {
          merchant_name: MOCK_QR_FIXED.merchant_name,
          merchant_vpa: MOCK_QR_FIXED.merchant_vpa,
          amount: MOCK_QR_FIXED.amount,
        });
      } else {
        navigation.replace('ImpactOpen', {
          merchant_name: '',
          merchant_vpa: '',
          source: 'qr_open',
        });
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [mode]);

  const scanY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 208],
  });
  const glowOpacity = glowPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.2, 0.45],
  });

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.eyebrow}>READING QR CODE</Text>

        <View style={styles.frameWrap}>
          {/* Ambient glow */}
          <Animated.View style={[styles.glow, { opacity: glowOpacity }]} />

          {/* Frame corners */}
          <Animated.View style={{ opacity: cornerFade }}>
            <View style={styles.frame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />

              {/* Scan line */}
              <Animated.View
                style={[
                  styles.scanLine,
                  { transform: [{ translateY: scanY }] },
                ]}
              />
            </View>
          </Animated.View>
        </View>

        <Text style={styles.hint}>Hold steady. Aligning…</Text>
      </View>
    </SafeAreaView>
  );
}

const FRAME_SIZE = 240;
const CORNER_LEN = 32;
const CORNER_WIDTH = 3;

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
  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.xl,
  },
  frameWrap: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: FRAME_SIZE + 120,
    height: FRAME_SIZE + 120,
    borderRadius: (FRAME_SIZE + 120) / 2,
    backgroundColor: colors.sage,
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderRadius: radius.lg,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: 'hidden',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_LEN,
    height: CORNER_LEN,
    borderColor: colors.ink,
  },
  cornerTL: {
    top: 12,
    left: 12,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: 12,
    right: 12,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: 12,
    left: 12,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: 12,
    right: 12,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 8,
  },
  scanLine: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 16,
    height: 2,
    backgroundColor: colors.sage,
    shadowColor: colors.sage,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  hint: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    marginTop: spacing.xl,
    fontStyle: 'italic',
  },
});