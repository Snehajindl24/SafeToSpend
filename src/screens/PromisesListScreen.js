// Promises List — full deck of every promise, grouped by type.
// Netflix-warm-dark. Poster cards in a 2-column grid, grouped by category.

import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getPromises } from '../api';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(n) {
  return `₹${Number(n).toLocaleString('en-IN')}`;
}

// ─── Type metadata ────────────────────────────────────────────────────────────
const TYPE_META = {
  flexible: {
    label: 'Flexible',
    description: 'Day-to-day spending',
    accent: 'sky',
  },
  fixed: {
    label: 'Fixed',
    description: 'Locked commitments',
    accent: 'lavender',
  },
  goal: {
    label: 'Goals',
    description: "Something you’re saving for",
    accent: 'sage',
  },
  cash: {
    label: 'Cash',
    description: 'Physical wallet',
    accent: 'butter',
  },
};

function accentColors(key) {
  return {
    color: colors[key],
    soft: colors[`${key}Soft`],
    deep: colors[`${key}Deep`],
  };
}

// ─── Promise Card ─────────────────────────────────────────────────────────────
function PromiseCard({ promise, onPress }) {
  const meta = TYPE_META[promise.type] || TYPE_META.flexible;
  const accent = accentColors(meta.accent);
  const { name, icon, type, allocated, remaining } = promise;

  let displayValue, displayLabel, progressPct;
  if (type === 'goal') {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    displayValue = `${Math.round(progressPct * 100)}%`;
    displayLabel = 'funded';
  } else if (type === 'cash') {
    displayValue = formatAmt(remaining);
    displayLabel = 'in wallet';
    progressPct = 1;
  } else {
    progressPct = allocated > 0 ? remaining / allocated : 0;
    displayValue = formatAmt(remaining);
    displayLabel = remaining <= 0 ? 'over budget' : 'left';
  }

  return (
    <PressableCard
      style={[styles.card, { backgroundColor: accent.soft }]}
      onPress={onPress}
    >
      <View style={styles.cardTop}>
        <Text style={styles.cardIcon}>{icon}</Text>
        {promise.trip_active && (
          <View style={styles.liveBadge}>
            <View style={[styles.liveDot, { backgroundColor: accent.color }]} />
            <Text style={[styles.liveText, { color: accent.color }]}>LIVE</Text>
          </View>
        )}
      </View>

      <View>
        <Text style={styles.cardName}>{name}</Text>
        {type !== 'cash' && type !== 'goal' && promise.cycle_days_remaining != null && (
          <Text style={styles.cardCycle}>
            {promise.cycle_days_remaining}d to reset
          </Text>
        )}
        {type === 'goal' && (
          <Text style={styles.cardCycle}>
            {formatAmt(remaining)} of {formatAmt(allocated)}
          </Text>
        )}
      </View>

      <View>
        <Text
          style={[
            styles.cardValue,
            remaining <= 0 && type !== 'goal' && type !== 'cash' && { color: colors.coral },
          ]}
        >
          {displayValue}
        </Text>
        <Text style={styles.cardLabel}>{displayLabel}</Text>
        <View style={styles.cardProgressTrack}>
          <View
            style={[
              styles.cardProgressFill,
              {
                width: `${Math.min(100, Math.max(4, progressPct * 100))}%`,
                backgroundColor: accent.color,
              },
            ]}
          />
        </View>
      </View>
    </PressableCard>
  );
}

// ─── Group Section ────────────────────────────────────────────────────────────
function Section({ type, promises, onPromisePress }) {
  const meta = TYPE_META[type];
  if (!meta || promises.length === 0) return null;

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{meta.label}</Text>
        <Text style={styles.sectionSub}>{meta.description}</Text>
      </View>

      <View style={styles.grid}>
        {promises.map(p => (
          <PromiseCard
            key={p.id}
            promise={p}
            onPress={() => onPromisePress(p)}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function PromisesListScreen({ navigation }) {
  const [promises, setPromises] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      getPromises().then(data => {
        setPromises(data.promises);
        setLoading(false);
      });
    }, [])
  );

  const flexible = promises.filter(p => p.type === 'flexible');
  const fixed = promises.filter(p => p.type === 'fixed');
  const goals = promises.filter(p => p.type === 'goal');
  const cash = promises.filter(p => p.type === 'cash');

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.ink} />
        </View>
      </SafeAreaView>
    );
  }

  const totalCommitted = promises
    .filter(p => p.type !== 'cash')
    .reduce((s, p) => s + p.allocated, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>YOUR PROMISES</Text>
            <Text style={styles.title}>
              Everything you've{'\n'}
              <Text style={styles.titleAccent}>set aside.</Text>
            </Text>
            <Text style={styles.subtitle}>
              {promises.length} promises · {formatAmt(totalCommitted)} committed
            </Text>
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => navigation.navigate('CreatePromise')}
          >
            <Text style={styles.addBtnText}>+</Text>
          </Pressable>
        </View>

        {/* Sections */}
        <Section
          type="flexible"
          promises={flexible}
          onPromisePress={p =>
            navigation.navigate('PromiseDetail', { promiseId: p.id })
          }
        />
        <Section
          type="goal"
          promises={goals}
          onPromisePress={p =>
            navigation.navigate('PromiseDetail', { promiseId: p.id })
          }
        />
        <Section
          type="fixed"
          promises={fixed}
          onPromisePress={p =>
            navigation.navigate('PromiseDetail', { promiseId: p.id })
          }
        />
        <Section
          type="cash"
          promises={cash}
          onPromisePress={p =>
            navigation.navigate('PromiseDetail', { promiseId: p.id })
          }
        />

        {promises.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No promises yet.</Text>
            <Text style={styles.emptySub}>
              Start by naming one thing you want to protect this month.
            </Text>
            <Pressable
              style={styles.emptyBtn}
              onPress={() => navigation.navigate('CreatePromise')}
            >
              <Text style={styles.emptyBtnText}>Make your first promise →</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  content: { paddingBottom: 60 },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.sm,
  },
  title: {
    fontFamily: typography.serif,
    fontSize: 30,
    color: colors.ink,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  titleAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
    color: colors.butter,
  },
  subtitle: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: spacing.sm,
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontFamily: typography.serifBold,
    fontSize: 26,
    color: colors.primaryText,
    lineHeight: 28,
  },

  // Section
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: typography.serifBold,
    fontSize: 18,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  sectionSub: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
     grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.md,
  },

  // Card
      card: {
    width: 172,
    minHeight: 200,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardIcon: {
    fontSize: 26,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgHigh,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  liveText: {
    fontFamily: typography.sansBold,
    fontSize: 9,
    letterSpacing: 0.6,
  },
    cardName: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
    flexShrink: 1,
  },
  cardCycle: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
  },
   cardValue: {
    fontFamily: typography.serifBlack,
    fontSize: 20,
    flexShrink: 1,
    color: colors.ink,
    letterSpacing: -0.5,
  },
  cardLabel: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkSoft,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  cardProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(245, 241, 234, 0.08)',
    overflow: 'hidden',
  },
  cardProgressFill: {
    height: '100%',
    borderRadius: 2,
  },

  // Empty
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    fontSize: 22,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  emptySub: {
    fontFamily: typography.sans,
    fontSize: 14,
    color: colors.inkSoft,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  emptyBtn: {
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
  },
  emptyBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.primaryText,
  },
});
