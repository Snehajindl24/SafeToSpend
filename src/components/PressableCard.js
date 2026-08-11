// PressableCard — a card that scales down slightly on press with spring physics.
// Wrap any tappable card in this instead of TouchableOpacity for premium feel.

import React, { useRef } from 'react';
import { Animated, Pressable } from 'react-native';

export default function PressableCard({
  children,
  onPress,
  style,
  disabled = false,
  scaleTo = 0.97,
  hapticStyle,
}) {
  const scale = useRef(new Animated.Value(1)).current;

  function handlePressIn() {
    Animated.spring(scale, {
      toValue: scaleTo,
      damping: 20,
      stiffness: 400,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }

  function handlePressOut() {
    Animated.spring(scale, {
      toValue: 1,
      damping: 15,
      stiffness: 300,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
    >
      <Animated.View
        style={[
          style,
          { transform: [{ scale }] },
          disabled && { opacity: 0.5 },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}