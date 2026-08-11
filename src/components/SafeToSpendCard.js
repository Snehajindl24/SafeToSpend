import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { colors, spacing, typography, radius, shadows } from '../theme';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental &&
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

function formatAmt(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export default function SafeToSpendCard({ data, onIncomeToggle }) {
  const [expanded, setExpanded] = useState(false);

  if (!data) return null;

  const { low, high, cycle_days_remaining, income_mode, breakdown } = data;
  const { discretionary_pool, upcoming_bill, margin } = breakdown || {};

  function toggleExpand() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(e => !e);
  }

  function handleIncomeToggle(val) {
    onIncomeToggle && onIncomeToggle(val ? 'irregular' : 'fixed');
  }

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={toggleExpand}
      activeOpacity={0.95}
    >
      <View style={styles.header}>
        <Text style={styles.label}>Safe to spend today</Text>
        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </View>

      <Text style={styles.range}>
        {formatAmt(low)} – {formatAmt(high)}
      </Text>

      {/* Day count — required per spec under the Safe-to-Spend number */}
      {cycle_days_remaining != null && (
        <Text style={styles.resetNote}>
          Resets in {cycle_days_remaining} day{cycle_days_remaining !== 1 ? 's' : ''}
        </Text>
      )}

      {expanded && (
        <View style={styles.breakdown}>
          <View style={styles.divider} />

          <Text style={styles.breakdownTitle}>How this is calculated</Text>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Discretionary pool</Text>
            <Text style={styles.breakdownValue}>
              {formatAmt(discretionary_pool)}
            </Text>
          </View>

          {upcoming_bill && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {upcoming_bill.name} due in {upcoming_bill.due_in_days}d
              </Text>
              <Text style={[styles.breakdownValue, styles.breakdownDeduct]}>
                − {formatAmt(upcoming_bill.amount)}
              </Text>
            </View>
          )}

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Buffer margin</Text>
            <Text style={[styles.breakdownValue, styles.breakdownDeduct]}>
              − {formatAmt(margin)}
            </Text>
          </View>

          <View style={styles.divider} />

          {/* Income mode toggle */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Text style={styles.toggleLabel}>Irregular income</Text>
              <Text style={styles.toggleSub}>
                Adjusts the divisor for unpredictable pay cycles
              </Text>
            </View>
            <Switch
              value={income_mode === 'irregular'}
              onValueChange={handleIncomeToggle}
              trackColor={{
                false: colors.border,
                true: colors.primary,
              }}
              thumbColor={colors.background}
            />
          </View>

          <View style={styles.divider} />

          <Text style={styles.reservedNote}>
            Reserved funds (Rent, Emergency) are excluded from this range. They
            are locked until their due date.
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: radius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.md,
    marginVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: typography.sm,
    fontWeight: typography.medium,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  chevron: {
    fontSize: typography.xs,
    color: colors.textMuted,
  },
  range: {
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  resetNote: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  breakdown: {
    marginTop: spacing.md,
  },
  breakdownTitle: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  breakdownLabel: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    flex: 1,
  },
  breakdownValue: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
  },
  breakdownDeduct: {
    color: colors.warning,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleLeft: {
    flex: 1,
    marginRight: spacing.md,
  },
  toggleLabel: {
    fontSize: typography.md,
    fontWeight: typography.medium,
    color: colors.textPrimary,
  },
  toggleSub: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  reservedNote: {
    fontSize: typography.xs,
    color: colors.textMuted,
    lineHeight: 16,
  },
});