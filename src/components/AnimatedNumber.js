// AnimatedNumber — smoothly counts up/down when the value changes.
// Used for Safe-to-Spend hero, promise balances, etc. Feels premium.

import React, { useEffect, useRef, useState } from 'react';
import { Text, Animated, Easing } from 'react-native';

export default function AnimatedNumber({
  value,
  style,
  prefix = '',
  suffix = '',
  duration = 800,
  formatter = null,
}) {
  const animated = useRef(new Animated.Value(value || 0)).current;
  const [display, setDisplay] = useState(value || 0);
  const previousValue = useRef(value || 0);

  useEffect(() => {
    const listener = animated.addListener(({ value: v }) => {
      setDisplay(v);
    });

    Animated.timing(animated, {
      toValue: value || 0,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      previousValue.current = value || 0;
    });

    return () => animated.removeListener(listener);
  }, [value]);

  const formatted = formatter
    ? formatter(display)
    : Math.round(display).toLocaleString('en-IN');

  return (
    <Text style={style}>
      {prefix}
      {formatted}
      {suffix}
    </Text>
  );
}