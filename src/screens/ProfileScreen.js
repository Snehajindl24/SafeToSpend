// Profile — trust content leads with market precedent, then specifics.
// AA link flow is a stub, clearly labeled. Warm dark editorial.

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Pressable,
} from 'react-native';
import { getUser, postAAConsent } from '../api';
import PressableCard from '../components/PressableCard';
import { colors, spacing, typography, radius } from '../theme';

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consentStatus, setConsentStatus] = useState(null);

  useEffect(() => {
    getUser().then(u => {
      setUser(u);
      setLoading(false);
    });
  }, []);

  async function handleLinkBank() {
    setConsentStatus('loading');
    try {
      await postAAConsent();
      setConsentStatus('stub_success');
    } catch {
      setConsentStatus('error');
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.ink} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Back */}
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Back</Text>
        </Pressable>

        {/* Identity */}
        <View style={styles.identity}>
          <View style={styles.avatarGlow} />
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{user.avatar_initials}</Text>
          </View>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.phone}>{user.phone_masked}</Text>
        </View>

        {/* Linked accounts */}
        <View style={styles.card}>
          <Text style={styles.cardEyebrow}>LINKED ACCOUNTS</Text>
          {user.linked_accounts.map(acct => (
            <View key={acct.id} style={styles.acctRow}>
              <View style={styles.acctIcon}>
                <Text style={styles.acctIconText}>🏦</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.acctBank}>{acct.bank_name}</Text>
                <Text style={styles.acctNumber}>{acct.masked_account}</Text>
              </View>
              <View style={styles.acctBadge}>
                <View style={styles.acctBadgeDot} />
                <Text style={styles.acctBadgeText}>Live</Text>
              </View>
            </View>
          ))}

          <PressableCard
            style={styles.linkBtn}
            onPress={handleLinkBank}
            disabled={consentStatus === 'loading'}
          >
            <Text style={styles.linkBtnText}>
              {consentStatus === 'loading'
                ? 'Connecting…'
                : consentStatus === 'stub_success'
                ? '✓ Link flow stub (success)'
                : '+ Link another bank account'}
            </Text>
          </PressableCard>

          {consentStatus === 'stub_success' && (
            <View style={styles.stubNote}>
              <Text style={styles.stubNoteTitle}>⚠ This is a placeholder</Text>
              <Text style={styles.stubNoteText}>
                In production this would redirect to your Account Aggregator
                provider's hosted consent flow (Finvu / Onemoney).
              </Text>
            </View>
          )}
        </View>

        {/* Trust content — leads with market precedent per spec */}
        <View style={styles.card}>
          <Text style={styles.cardEyebrow}>WHY YOU CAN TRUST THIS</Text>

          <Text style={styles.trustLead}>
            Apps like fi.money and CRED already connect to your bank through
            India's Account Aggregator framework — and they're live on both
            app stores without holding a banking licence. Arro works the same
            way.
          </Text>

          <View style={styles.trustDivider} />

          <TrustLine icon="🏛️" bold="Connected via RBI's Account Aggregator framework">
            consent-based, revocable anytime.
          </TrustLine>
          <TrustLine icon="🔒" bold="We never see your SMS messages">
            or your device contacts.
          </TrustLine>
          <TrustLine icon="📍" bold="No location data">
            is collected, ever.
          </TrustLine>
          <TrustLine icon="🚫" bold="Your UPI PIN never touches this app.">
            Payments happen in your existing UPI app — we hand off and step back.
          </TrustLine>
          <TrustLine icon="👁" bold="Read-only access">
            to transaction data only. We cannot move, hold, or initiate any payment.
          </TrustLine>
        </View>

        <Text style={styles.footer}>Arro v1.0 · Made with care</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function TrustLine({ icon, bold, children }) {
  return (
    <View style={styles.trustLine}>
      <Text style={styles.trustIcon}>{icon}</Text>
      <Text style={styles.trustText}>
        <Text style={styles.trustBold}>{bold}</Text>{' '}{children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, height: '100vh', overflow: 'hidden' },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: 60 },

  backBtn: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  backBtnText: {
    fontFamily: typography.sansMedium,
    fontSize: 14,
    color: colors.inkSoft,
  },

  identity: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    position: 'relative',
  },
  avatarGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.butter,
    opacity: 0.12,
    top: 10,
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: {
    fontFamily: typography.serifBlack,
    fontSize: 26,
    color: colors.ink,
    letterSpacing: 0.5,
  },
  name: {
    fontFamily: typography.serifBold,
    fontSize: 24,
    color: colors.ink,
    letterSpacing: -0.3,
  },
  phone: {
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    marginTop: 4,
  },

  card: {
    backgroundColor: colors.bgElevated,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  cardEyebrow: {
    fontFamily: typography.sansSemibold,
    fontSize: 11,
    color: colors.inkMuted,
    letterSpacing: 2,
    marginBottom: spacing.md,
  },

  acctRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  acctIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.bgHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  acctIconText: {
    fontSize: 18,
  },
  acctBank: {
    fontFamily: typography.sansSemibold,
    fontSize: 15,
    color: colors.ink,
  },
  acctNumber: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    marginTop: 2,
  },
  acctBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageSoft,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  acctBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.sage,
    marginRight: 5,
  },
  acctBadgeText: {
    fontFamily: typography.sansSemibold,
    fontSize: 10,
    color: colors.sage,
    letterSpacing: 0.4,
  },

  linkBtn: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.hairlineStrong,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  linkBtnText: {
    fontFamily: typography.sansSemibold,
    fontSize: 14,
    color: colors.ink,
  },

  stubNote: {
    marginTop: spacing.sm,
    padding: spacing.md,
    backgroundColor: colors.butterSoft,
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.butter,
  },
  stubNoteTitle: {
    fontFamily: typography.sansBold,
    fontSize: 12,
    color: colors.ink,
    marginBottom: 4,
  },
  stubNoteText: {
    fontFamily: typography.sans,
    fontSize: 12,
    color: colors.inkSoft,
    lineHeight: 18,
  },

  trustLead: {
    fontFamily: typography.serif,
    fontSize: 15,
    color: colors.ink,
    lineHeight: 24,
    marginBottom: spacing.md,
  },
  trustDivider: {
    height: 1,
    backgroundColor: colors.hairline,
    marginBottom: spacing.md,
  },
  trustLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing.sm,
  },
  trustIcon: {
    fontSize: 16,
    marginRight: spacing.md,
    marginTop: 2,
  },
  trustText: {
    flex: 1,
    fontFamily: typography.sans,
    fontSize: 13,
    color: colors.inkSoft,
    lineHeight: 20,
  },
  trustBold: {
    fontFamily: typography.sansSemibold,
    color: colors.ink,
  },

  footer: {
    fontFamily: typography.sans,
    fontSize: 11,
    color: colors.inkMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
    fontStyle: 'italic',
  },
});