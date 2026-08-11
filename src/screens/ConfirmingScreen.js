// Confirming — brief moment after payment handoff.
// No animations — plain visible layout that works reliably on web + native.

import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { colors, spacing, typography } from '../theme';

export default function ConfirmingScreen({ navigation }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      navigation.replace('Main');
    }, 1600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.checkDisc}>
          <Text style={styles.check}>✓</Text>
        </View>

        <Text style={styles.label}>Payment confirmed</Text>
        <Text style={styles.sub}>Updating your promises…</Text>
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
  checkDisc: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.sage,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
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
  },
  sub: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
  },
});