import 'react-native-gesture-handler';
import { enableScreens } from 'react-native-screens';
enableScreens(false);
import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
  Fraunces_900Black,
} from '@expo-google-fonts/fraunces';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

import AppNavigator from './src/navigation';
import { colors } from './src/theme';
// Web-only: force scroll on React Native Web containers.
// RN Web renders SafeAreaView/View as divs with overflow: hidden by default,
// which breaks scrolling. This CSS injection undoes that for scroll containers.
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = `
    html, body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
    }
    #root {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    #root > div {
      flex: 1;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    /* React Native Web wraps every screen in a flex div with overflow: hidden.
       Force it to allow scrolling instead of clipping content. */
    .r-flex-13awgt0 {
      overflow-y: auto !important;
    }
    /* Force RN ScrollView children to actually scroll */
    div[class*="css-view"][style*="overflow"] {
      overflow-y: auto !important;
    }
    /* Scrollbars */
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(245, 241, 234, 0.15); border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(245, 241, 234, 0.3); }
  `;
  document.head.appendChild(style);
}
export default function App() {
  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    Fraunces_900Black,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color={colors.ink} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <AppNavigator />
    </>
  );
}