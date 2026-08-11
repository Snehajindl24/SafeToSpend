// Two-mechanism undo per spec:
// 1. This toast — 5-second window with "Undo" button.
// 2. The persistent "Recently resolved" list (RecentlyResolved.js) with "Fix" links.
// Both must be present; never only one.

import React, { useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, StyleSheet, View } from 'react-native';
import { colors, spacing, typography, radius } from '../theme';

export default function UndoToast({ message, onUndo, onDismiss, visible }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);

  useEffect(() => {
    if (visible) {
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      timerRef.current = setTimeout(() => {
        dismiss();
      }, 5000);
    } else {
      opacity.setValue(0);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [visible]);

  function dismiss() {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onDismiss && onDismiss();
    });
  }

  function handleUndo() {
    if (timerRef.current) clearTimeout(timerRef.current);
    onUndo && onUndo();
    dismiss();
  }

  if (!visible) return null;

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      <Text style={styles.message} numberOfLines={2}>
        {message}
      </Text>
      <TouchableOpacity onPress={handleUndo} style={styles.undoBtn} activeOpacity={0.7}>
        <Text style={styles.undoText}>Undo</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 80,
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.toastBg,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    zIndex: 9999,
    elevation: 10,
  },
  message: {
    flex: 1,
    color: colors.toastText,
    fontSize: typography.sm,
    fontWeight: typography.regular,
  },
  undoBtn: {
    marginLeft: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  undoText: {
    color: colors.toastAction,
    fontSize: typography.sm,
    fontWeight: typography.bold,
    letterSpacing: 0.5,
  },
});