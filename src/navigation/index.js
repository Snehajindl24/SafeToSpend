import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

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

const Stack = createStackNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Intro"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Intro" component={IntroScreen} />
        <Stack.Screen name="Hero" component={HeroScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen
          name="PromiseDetail"
          component={PromiseDetailScreen}
          options={{ headerShown: true, title: 'Promise' }}
        />
        <Stack.Screen
          name="CreatePromise"
          component={CreatePromiseScreen}
          options={{ headerShown: true, title: 'New Promise' }}
        />
        <Stack.Screen
          name="Recategorize"
          component={RecategorizeScreen}
          options={{ headerShown: true, title: 'Recategorize' }}
        />
        <Stack.Screen
          name="Scanning"
          component={ScanningScreen}
          options={{ headerShown: true, title: 'Scanning QR…' }}
        />
        <Stack.Screen
          name="Impact"
          component={ImpactScreen}
          options={{ headerShown: true, title: 'Payment impact' }}
        />
        <Stack.Screen
          name="ImpactOpen"
          component={ImpactOpenScreen}
          options={{ headerShown: true, title: 'Pay' }}
        />
        <Stack.Screen
          name="Confirming"
          component={ConfirmingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={{ headerShown: true, title: 'Profile' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}