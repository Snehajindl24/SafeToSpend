// Create Promise — a quiet, deliberate flow. One question at a time visually.
// Name → amount → type → reset period. Warm dark, editorial.

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  Animated,
  Easing,
} from 'react-native';
import { createPromise } from '../api';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

const TYPES = [
  { id: 'flexible', label: 'Flexible', desc: 'Day-to-day spending', accent: 'sky' },
  { id: 'fixed',    label: 'Fixed',    desc: 'Locked commitments',  accent: 'lavender' },
  { id: 'goal',     label: 'Goal',     desc: 'Something to save toward', accent: 'sage' },
];
// Emoji picker — curated set. Users pick what feels right for their promise.
const ICON_CHOICES = [
  '🍱', '☕', '🍕', '🛒', '🥗',
  '🚗', '🚕', '✈️', '🚊', '⛽',
  '🛍️', '👕', '👟', '💄', '📱',
  '🏠', '💡', '💧', '🌐', '📺',
  '🎬', '🎮', '🎵', '📚', '🎨',
  '💪', '🏋️', '🧘', '⚽', '🎾',
  '🏖️', '🎯', '💰', '🎁', '💎',
  '🛡️', '❤️', '🌱', '✨', '⭐',
];
const PERIODS = [
  { id: 'weekly',  label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'custom',  label: 'Custom' },
];

function accentFor(key) {
  return {
    color: colors[key],
    soft: colors[`${key}Soft`],
  };
}

function Chip({ label, sub, selected, onPress, accent }) {
  return (
    <PressableCard
      style={[
        styles.chip,
        selected && { backgroundColor: accent?.soft || colors.bgHigh, borderColor: accent?.color || colors.hairlineStrong },
      ]}
      onPress={onPress}
    >
      <Text
        style={[
          styles.chipLabel,
          selected && { color: colors.ink },
        ]}
      >
        {label}
      </Text>
      {sub && (
        <Text
          style={[
            styles.chipSub,
            selected && { color: colors.inkSoft },
          ]}
        >
          {sub}
        </Text>
      )}
    </PressableCard>
  );
}

export default function CreatePromiseScreen({ navigation }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✨');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState(null);
  const [period, setPeriod] = useState(null);
  const [customDays, setCustomDays] = useState('');
  const [saving, setSaving] = useState(false);


  const canSave =
    name.trim().length > 0 &&
    Number(amount) > 0 &&
    type !== null &&
    (type === 'goal' || period !== null);

    const [celebrating, setCelebrating] = useState(false);

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      const cycle_period =
        type === 'goal'
          ? null
          : period === 'custom'
          ? `custom_${customDays}d`
          : period;

      await createPromise({
        name: name.trim(),
        type,
        starting_amount: Number(amount),
        cycle_period,
        icon,
      });

      // Show celebration, then return
      setSaving(false);
      setCelebrating(true);
    } catch (e) {
      Alert.alert('Could not create', 'Please try again.');
      setSaving(false);
    }
  }
  const selectedType = TYPES.find(t => t.id === type);
  const selectedAccent = selectedType ? accentFor(selectedType.accent) : null;

  if (celebrating) {
    return <Celebration name={name.trim()} onDone={() => navigation.goBack()} />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>← Back</Text>
          </Pressable>

          <Text style={styles.eyebrow}>MAKE A PROMISE</Text>
          <Text style={styles.headline}>
            What are you{'\n'}
            <Text style={styles.headlineAccent}>protecting?</Text>
          </Text>

          {/* Icon picker */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Pick an icon</Text>
            <View style={styles.iconGrid}>
              {ICON_CHOICES.map(emoji => (
                <Pressable
                  key={emoji}
                  style={[
                    styles.iconChip,
                    icon === emoji && styles.iconChipSelected,
                  ]}
                  onPress={() => setIcon(emoji)}
                >
                  <Text style={styles.iconChipText}>{emoji}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Name */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Name it</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Groceries, Gym, Italy trip"
              placeholderTextColor={colors.inkMuted}
            />
          </View>

          {/* Amount */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>
              {type === 'goal' ? 'Target amount' : 'Monthly amount'}
            </Text>
            <View style={styles.amountInputWrap}>
              <Text style={styles.amountPrefix}>₹</Text>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0"
                placeholderTextColor={colors.inkMuted}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Type */}
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>What kind?</Text>
            <View style={styles.chipRow}>
              {TYPES.map(t => {
                const a = accentFor(t.accent);
                return (
                  <Chip
                    key={t.id}
                    label={t.label}
                    sub={t.desc}
                    selected={type === t.id}
                    accent={a}
                    onPress={() => setType(t.id)}
                  />
                );
              })}
            </View>
          </View>

          {/* Reset period — required for non-goals */}
          {type && type !== 'goal' && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>
                When does it reset? <Text style={styles.required}>required</Text>
              </Text>
              <View style={styles.chipRow}>
                {PERIODS.map(p => (
                  <Chip
                    key={p.id}
                    label={p.label}
                    selected={period === p.id}
                    accent={selectedAccent}
                    onPress={() => setPeriod(p.id)}
                  />
                ))}
              </View>
              {period === 'custom' && (
                <View style={{ marginTop: spacing.md }}>
                  <Text style={styles.fieldLabel}>How many days?</Text>
                  <TextInput
                    style={styles.input}
                    value={customDays}
                    onChangeText={setCustomDays}
                    placeholder="e.g. 14"
                    placeholderTextColor={colors.inkMuted}
                    keyboardType="numeric"
                  />
                </View>
              )}
            </View>
          )}

          {/* Save */}
          <PressableCard
            style={[
              styles.saveBtn,
              !canSave && { opacity: 0.35 },
            ]}
            onPress={handleSave}
            disabled={!canSave || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.primaryText} />
            ) : (
              <Text style={styles.saveBtnText}>Create promise →</Text>
            )}
          </PressableCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  content: { padding: spacing.lg, paddingBottom: 60 },

  backBtn: {
    paddingBottom: spacing.md,
  },
  backBtnText: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.inkSoft,
  },

  eyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2.5,
    marginBottom: spacing.sm,
  },
  headline: {
    fontFamily: typography.serif,
    fontSize: 32,
    color: colors.ink,
    lineHeight: 40,
    letterSpacing: -0.5,
    marginBottom: spacing.xl,
  },
  headlineAccent: {
    fontFamily: typography.serifBlack,
    fontStyle: 'italic',
    color: colors.butter,
  },

  field: {
    marginBottom: spacing.xl,
  },
  fieldLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  required: {
    fontFamily: typography.sansSemibold,
    color: colors.coral,
    letterSpacing: 1.5,
  },
  input: {
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: typography.sans,
    fontSize: 16,
    color: colors.ink,
  },

  amountInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  amountPrefix: {
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    marginRight: 4,
  },
  amountInput: {
    flex: 1,
    padding: spacing.md,
    paddingLeft: 0,
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    letterSpacing: -0.5,
  },

  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.bgElevated,
    minWidth: 100,
  },
  chipLabel: {
    fontFamily: typography.sansSemibold,
    fontSize: 14,
    color: colors.inkSoft,
  },
  chipSub: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    marginTop: 2,
  },

  saveBtn: {
    backgroundColor: colors.ink,
    borderRadius: radius.full,
    paddingVertical: 20,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 16,
    color: colors.primaryText,
    letterSpacing: 0.2,
  },
    iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  iconChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconChipSelected: {
    borderColor: colors.butter,
    backgroundColor: colors.butterSoft,
    borderWidth: 2,
  },
  iconChipText: {
    fontSize: 20,
  },
});
// ─── Celebration ──────────────────────────────────────────────────────────────
function Celebration({ name, onDone }) {
  const discScale = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(glowScale, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(discScale, {
          toValue: 1,
          damping: 14,
          stiffness: 140,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(checkScale, {
        toValue: 1,
        damping: 10,
        stiffness: 180,
        useNativeDriver: true,
      }),
      Animated.timing(textFade, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(onDone, 1600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={celebStyles.safe}>
      <View style={celebStyles.container}>
        <Animated.View
          style={[
            celebStyles.glow,
            {
              transform: [{ scale: glowScale }],
              opacity: glowScale.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.55],
              }),
            },
          ]}
        />
        <Animated.View
          style={[
            celebStyles.disc,
            { transform: [{ scale: discScale }], opacity: discScale },
          ]}
        >
          <Animated.Text
            style={[celebStyles.check, { transform: [{ scale: checkScale }] }]}
          >
            ✓
          </Animated.Text>
        </Animated.View>

        <Animated.View style={{ opacity: textFade, alignItems: 'center' }}>
          <Text style={celebStyles.label}>Promise made.</Text>
          <Text style={celebStyles.sub}>
            <Text style={celebStyles.subEm}>{name}</Text> is being protected.
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const celebStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#12100E' },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  glow: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: '#8FB37A',
    top: '20%',
  },
  disc: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#8FB37A',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    zIndex: 2,
  },
  check: {
    fontSize: 48,
    color: '#12100E',
    fontWeight: '900',
    lineHeight: 52,
  },
  label: {
    fontFamily: 'Fraunces_700Bold',
    fontSize: 32,
    color: '#F5F1EA',
    letterSpacing: -0.5,
    marginBottom: 12,
    textAlign: 'center',
    zIndex: 2,
  },
  sub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#B8B0A3',
    textAlign: 'center',
    zIndex: 2,
  },
  subEm: {
    fontFamily: 'Inter_600SemiBold',
    color: '#F5F1EA',
  },
});