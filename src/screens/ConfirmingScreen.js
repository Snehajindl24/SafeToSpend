// Confirming — brief celebratory moment after payment handoff.
// Cream checkmark that draws in, warm sage glow, calm return to Home.

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
  Easing,
} from 'react-native';
import { colors, spacing, typography } from '../theme';

export default function ConfirmingScreen({ navigation }) {
  const orbScale = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const labelFade = useRef(new Animated.Value(0)).current;
  const subFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      // Orb expands
      Animated.spring(orbScale, {
        toValue: 1,
        damping: 14,
        stiffness: 140,
        useNativeDriver: true,
      }),
      // Check draws in
      Animated.spring(checkScale, {
        toValue: 1,
        damping: 10,
        stiffness: 180,
        useNativeDriver: true,
      }),
      // Text fades up
      Animated.parallel([
        Animated.timing(labelFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(subFade, {
          toValue: 1,
          duration: 500,
          delay: 100,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    const timer = setTimeout(() => {
      navigation.replace('Main');
    }, 1900);

    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Ambient glow */}
        <Animated.View
          style={[
            styles.glow,
            {
              transform: [{ scale: orbScale }],
              opacity: orbScale.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.55],
              }),
            },
          ]}
        />

        {/* Check disc */}
        <Animated.View
          style={[
            styles.checkDisc,
            {
              transform: [{ scale: orbScale }],
              opacity: orbScale,
            },
          ]}
        >
          <Animated.Text
            style={[
              styles.check,
              {
                transform: [{ scale: checkScale }],
              },
            ]}
          >
            ✓
          </Animated.Text>
        </Animated.View>

        <Animated.Text style={[styles.label, { opacity: labelFade }]}>
          Payment confirmed
        </Animated.Text>

        <Animated.Text style={[styles.sub, { opacity: subFade }]}>
          Updating your promises…
        </Animated.Text>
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
  glow: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: colors.sage,
    top: '20%',
  },
  checkDisc: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
    zIndex: 2,
  },
  check: {
    fontSize: 48,
    color: colors.bg,
    fontWeight: '900',
    lineHeight: 52,
  },
  label: {
    fontFamily: typography.serifBold,
    fontSize: 28,
    color: colors.ink,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
    textAlign: 'center',
    zIndex: 2,
  },
  sub: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
    zIndex: 2,
  },
});