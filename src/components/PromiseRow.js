import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

function ProgressBar({ pct, overBudget }) {
  const fill = Math.min(pct, 1);
  const barColor = overBudget
    ? colors.danger
    : pct > 0.85
    ? colors.warning
    : colors.progressFill;

  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          { width: `${Math.round(fill * 100)}%`, backgroundColor: barColor },
        ]}
      />
    </View>
  );
}

export default function PromiseRow({ promise, onPress }) {
  const { name, icon, type, allocated, remaining, cycle_days_remaining, trip_active } = promise;

  const renderRight = () => {
    if (type === 'cash') {
      return (
        <View style={styles.right}>
          <Text style={styles.balance}>{formatAmt(remaining)}</Text>
          <Text style={styles.label}>wallet</Text>
        </View>
      );
    }

    if (type === 'goal') {
      const pct = allocated > 0 ? remaining / allocated : 0;
      return (
        <View style={styles.right}>
          <Text style={styles.balance}>{Math.round(pct * 100)}%</Text>
          <Text style={styles.label}>funded</Text>
        </View>
      );
    }

    // flexible / fixed
    const pct = allocated > 0 ? (allocated - remaining) / allocated : 0;
    const overBudget = remaining <= 0;
    return (
      <View style={styles.right}>
        <Text style={[styles.balance, overBudget && styles.overBudget]}>
          {formatAmt(remaining)}
        </Text>
        <Text style={styles.label}>left</Text>
      </View>
    );
  };

  const showDayCount =
    type !== 'cash' && type !== 'goal' && !promise.is_reserve;

  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.icon}>{icon}</Text>
      <View style={styles.middle}>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{name}</Text>
          {trip_active && (
            <View style={styles.tripBadge}>
              <Text style={styles.tripBadgeText}>ACTIVE TRIP</Text>
            </View>
          )}
        </View>
        {/* Day count — required per spec for all non-cash, non-reserve promises */}
        {showDayCount && cycle_days_remaining != null && (
          <Text style={styles.dayCount}>
            Resets in {cycle_days_remaining}d
          </Text>
        )}
        {type === 'flexible' || type === 'fixed' ? (
          <ProgressBar
            pct={allocated > 0 ? (allocated - remaining) / allocated : 0}
            overBudget={remaining <= 0}
          />
        ) : null}
        {type === 'goal' && allocated > 0 ? (
          <ProgressBar pct={remaining / allocated} overBudget={false} />
        ) : null}
      </View>
      {renderRight()}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  icon: {
    fontSize: 26,
    marginRight: spacing.md,
    width: 36,
    textAlign: 'center',
  },
  middle: {
    flex: 1,
    marginRight: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  name: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
  },
  dayCount: {
    fontSize: typography.xs,
    color: colors.textSecondary,
    marginTop: 2,
    marginBottom: 4,
  },
  progressTrack: {
    height: 3,
    backgroundColor: colors.progressTrack,
    borderRadius: radius.full,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
  right: {
    alignItems: 'flex-end',
    minWidth: 70,
  },
  balance: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
  },
  overBudget: {
    color: colors.danger,
  },
  label: {
    fontSize: typography.xs,
    color: colors.textSecondary,
  },
  tripBadge: {
    marginLeft: spacing.sm,
    backgroundColor: colors.accentLight,
    borderRadius: radius.sm,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  tripBadgeText: {
    fontSize: 9,
    fontWeight: typography.bold,
    color: colors.accent,
    letterSpacing: 0.5,
  },
});