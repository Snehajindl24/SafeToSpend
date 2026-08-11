// Intro — editorial, confident, first impression matters.
// Struck-through negative framing → clear positive statement → single CTA.

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
  Pressable,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';

export default function IntroScreen({ navigation }) {
  const fade1 = useRef(new Animated.Value(0)).current;
  const fade2 = useRef(new Animated.Value(0)).current;
  const fade3 = useRef(new Animated.Value(0)).current;
  const fade4 = useRef(new Animated.Value(0)).current;
  const btnScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.stagger(280, [
      Animated.timing(fade1, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(fade2, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(fade3, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(fade4, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.content}>
          {/* Small eyebrow label */}
          <Animated.Text style={[styles.eyebrow, { opacity: fade1 }]}>
            ARRO
          </Animated.Text>

          {/* Struck-through phrases */}
          <Animated.View
            style={[
              styles.strikeGroup,
              {
                opacity: fade1,
                transform: [
                  { translateY: fade1.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                ],
              },
            ]}
          >
            <Text style={styles.strikeText}>Not a budgeting app.</Text>
            <View style={styles.strikeBar} />
          </Animated.View>

          <Animated.View
            style={[
              styles.strikeGroup,
              {
                marginTop: spacing.sm,
                opacity: fade2,
                transform: [
                  { translateY: fade2.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                ],
              },
            ]}
          >
            <Text style={styles.strikeText}>Not a tracker.</Text>
            <View style={styles.strikeBar} />
          </Animated.View>

          {/* Headline */}
          <Animated.View
            style={{
              opacity: fade3,
              transform: [
                { translateY: fade3.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
              ],
              marginTop: spacing.xxl,
            }}
          >
            <Text style={styles.headline}>
              We tell you if you can{'\n'}
              <Text style={styles.headlineAccent}>safely spend</Text> right now —
            </Text>
            <Text style={styles.headlineBold}>
              before you pay, not after.
            </Text>

            <Text style={styles.sub}>
              A quiet number you'll trust. Refreshed every time your money
              moves.
            </Text>
          </Animated.View>
        </View>

        <Animated.View
          style={{
            opacity: fade4,
            transform: [{ scale: btnScale }],
          }}
        >
          <Pressable
            onPressIn={() => {
              Animated.spring(btnScale, {
                toValue: 0.96,
                useNativeDriver: true,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(btnScale, {
                toValue: 1,
                useNativeDriver: true,
              }).start();
            }}
            onPress={() => navigation.replace('Hero')}
            style={styles.btn}
          >
            <Text style={styles.btnText}>Show me the number →</Text>
          </Pressable>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: typography.xs,
    color: colors.inkMuted,
    letterSpacing: 3,
    marginBottom: spacing.xxxl,
  },
  strikeGroup: {
    position: 'relative',
    alignSelf: 'flex-start',
  },
  strikeText: {
    fontFamily: typography.serif,
    fontSize: 28,
    color: colors.inkMuted,
  },
  strikeBar: {
    position: 'absolute',
    left: -4,
    right: -4,
    top: '55%',
    height: 2,
    backgroundColor: colors.inkMuted,
    transform: [{ rotate: '-1deg' }],
  },
  headline: {
    fontFamily: typography.serif,
    fontSize: 32,
    color: colors.ink,
    lineHeight: 42,
  },
  headlineAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
    color: colors.sageDeep,
  },
  headlineBold: {
    fontFamily: typography.serifBlack,
    fontSize: 32,
    color: colors.ink,
    lineHeight: 42,
    marginTop: spacing.xs,
  },
  sub: {
    fontFamily: typography.sans,
    fontSize: 16,
    color: colors.inkSoft,
    lineHeight: 24,
    marginTop: spacing.lg,
    maxWidth: 320,
  },
  btn: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingVertical: 20,
    alignItems: 'center',
  },
  btnText: {
    color: colors.primaryText,
    fontFamily: typography.sansSemibold,
    fontSize: 17,
    letterSpacing: 0.2,
  },
});