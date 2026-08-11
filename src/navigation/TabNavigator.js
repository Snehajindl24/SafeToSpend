// Tab bar — warm dark, cream text, big scan FAB in the middle.
// Now with live Review badge count.

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import PromisesListScreen from '../screens/PromisesListScreen';
import ReviewScreen from '../screens/ReviewScreen';
import { getPendingTransactions } from '../api';
import { colors, typography, spacing } from '../theme';

const Tab = createBottomTabNavigator();

function ScanButton({ onPress }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.scanBtn,
        pressed && { transform: [{ scale: 0.94 }] },
      ]}
      onPress={onPress}
      accessibilityLabel="Scan QR or pay by UPI ID"
    >
      <Ionicons name="scan-outline" size={26} color={colors.primaryText} />
    </Pressable>
  );
}

export default function TabNavigator() {
  const [pendingCount, setPendingCount] = useState(0);

  // Poll pending count every 3 seconds so the badge stays fresh.
  // In production this would be push-driven (websocket / server-sent event).
  useEffect(() => {
    let mounted = true;
    async function refresh() {
      try {
        const { items } = await getPendingTransactions();
        if (mounted) setPendingCount(items.length);
      } catch {}
    }
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: colors.tabActive,
        tabBarInactiveTintColor: colors.tabInactive,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color }) => {
          let iconName;
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Promises') iconName = focused ? 'layers' : 'layers-outline';
          else if (route.name === 'Review') iconName = focused ? 'flag' : 'flag-outline';
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen
        name="Scan"
        component={HomeScreen}
        options={({ navigation }) => ({
          tabBarLabel: '',
          tabBarIcon: () => null,
          tabBarButton: () => (
            <ScanButton
              onPress={() => navigation.navigate('Scanning', { mode: 'qr' })}
            />
          ),
        })}
      />
      <Tab.Screen name="Promises" component={PromisesListScreen} />
      <Tab.Screen
        name="Review"
        component={ReviewScreen}
        options={{
          tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.tabBar,
    borderTopColor: colors.tabBarBorder,
    borderTopWidth: 1,
    height: 68,
    paddingBottom: 10,
    paddingTop: 10,
  },
  tabLabel: {
    fontFamily: typography.sansMedium,
    fontSize: 11,
    letterSpacing: 0.3,
  },
  scanBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  badge: {
    backgroundColor: colors.coral,
    color: colors.ink,
    fontFamily: typography.sansBold,
    fontSize: 10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    lineHeight: 16,
  },
});