// Persistent audit list — the second undo mechanism. Shows last 5 resolved
// transactions with "Fix" links that navigate to Recategorize at any time.

import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from 'react-native';
import { colors, spacing, typography, radius } from '../theme';

function formatAmt(amount) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function resolutionLabel(resolution) {
  if (!resolution) return 'Resolved';
  switch (resolution.type) {
    case 'correct':
      return `→ ${resolution.promise_name}`;
    case 'reassign':
      return `${resolution.from_promise_name} → ${resolution.promise_name}`;
    case 'split':
      return `Split across ${resolution.splits?.length || 2} promises`;
    case 'share':
      return `Shared (${resolution.split_count} people)`;
    default:
      return 'Resolved';
  }
}

export default function RecentlyResolved({ items, onFix }) {
  if (!items || items.length === 0) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Recently resolved</Text>
      {items.map(item => (
        <View key={item.id} style={styles.row}>
          <View style={styles.left}>
            <Text style={styles.desc} numberOfLines={1}>
              {item.description}
            </Text>
            <Text style={styles.resolution} numberOfLines={1}>
              {resolutionLabel(item.resolution)}
            </Text>
          </View>
          <View style={styles.right}>
            <Text style={styles.amount}>
              {item.direction === 'credit' ? '+' : '-'}{formatAmt(item.amount)}
            </Text>
            <TouchableOpacity
              onPress={() => onFix && onFix(item)}
              style={styles.fixBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.fixText}>Fix</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  heading: {
    fontSize: typography.sm,
    fontWeight: typography.semibold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  left: {
    flex: 1,
    marginRight: spacing.sm,
  },
  desc: {
    fontSize: typography.md,
    fontWeight: typography.medium,
    color: colors.textPrimary,
  },
  resolution: {
    fontSize: typography.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: typography.md,
    fontWeight: typography.semibold,
    color: colors.textPrimary,
  },
  fixBtn: {
    marginTop: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  fixText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.accent,
  },
});