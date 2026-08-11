import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createStackNavigator, TransitionPresets, CardStyleInterpolators } from '@react-navigation/stack';

import IntroScreen from '../screens/IntroScreen';
import HeroScreen from '../screens/HeroScreen';
import MainTabs from './TabNavigator';
import PromiseDetailScreen from '../screens/PromiseDetailScreen';
import CreatePromiseScreen from '../screens/CreatePromiseScreen';
import RecategorizeScreen from '../screens/RecategorizeScreen';
import ScanningScreen from '../screens/ScanningScreen';
import ImpactScreen from '../screens/ImpactScreen';
import ImpactOpenScreen from '../screens/ImpactOpenScreen';
import ConfirmingScreen from '../screens/ConfirmingScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../theme';

const Stack = createStackNavigator();

// Custom theme so nav background matches our warm dark bg (no white flash on transitions)
const AppTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.bg,
    text: colors.ink,
    border: colors.hairline,
    primary: colors.ink,
  },
};

// Base screen options: smooth cross-fade + slide from right for pushes
const defaultScreenOptions = {
  headerShown: false,
  cardStyle: { backgroundColor: colors.bg },
  cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
  transitionSpec: {
    open: {
      animation: 'timing',
      config: { duration: 320 },
    },
    close: {
      animation: 'timing',
      config: { duration: 260 },
    },
  },
};

// Modal-style: slide up from bottom (used for Impact, Recategorize, Create Promise)
const modalScreenOptions = {
  ...defaultScreenOptions,
  cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
  gestureEnabled: true,
  gestureDirection: 'vertical',
};

// Fade: for Hero and Confirming (celebratory in-place moments)
const fadeScreenOptions = {
  ...defaultScreenOptions,
  cardStyleInterpolator: ({ current }) => ({
    cardStyle: { opacity: current.progress },
  }),
  transitionSpec: {
    open: { animation: 'timing', config: { duration: 450 } },
    close: { animation: 'timing', config: { duration: 300 } },
  },
};

export default function AppNavigator() {
  return (
    <NavigationContainer theme={AppTheme}>
      <Stack.Navigator
        initialRouteName="Intro"
        screenOptions={defaultScreenOptions}
      >
        <Stack.Screen name="Intro" component={IntroScreen} options={fadeScreenOptions} />
        <Stack.Screen name="Hero" component={HeroScreen} options={fadeScreenOptions} />
        <Stack.Screen name="Main" component={MainTabs} options={fadeScreenOptions} />

        {/* Detail views — slide from right (feels like drilling in) */}
        <Stack.Screen name="PromiseDetail" component={PromiseDetailScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />

        {/* Creation & payment flows — slide up from bottom (feels like a task) */}
        <Stack.Screen name="CreatePromise" component={CreatePromiseScreen} options={modalScreenOptions} />
        <Stack.Screen name="Recategorize" component={RecategorizeScreen} options={modalScreenOptions} />
        <Stack.Screen name="Scanning" component={ScanningScreen} options={modalScreenOptions} />
        <Stack.Screen name="Impact" component={ImpactScreen} options={modalScreenOptions} />
        <Stack.Screen name="ImpactOpen" component={ImpactOpenScreen} options={modalScreenOptions} />

        {/* Celebratory — fade in */}
        <Stack.Screen name="Confirming" component={ConfirmingScreen} options={fadeScreenOptions} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}