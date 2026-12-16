import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { haptics } from '../../lib/haptics';
import { PIN_LENGTH } from '../../lib/config';
import { motion, radius, size, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';

type DotsProps = { filled: number; shakeKey?: number };

function Dot({ filled }: { filled: boolean }) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (filled) {
      scale.value = withSequence(withSpring(1.35, motion.pop), withSpring(1, motion.pop));
    }
  }, [filled, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View
      style={[
        styles.dot,
        filled ? { borderColor: colors.fg, backgroundColor: colors.fg } : { borderColor: colors.line },
        pop,
      ]}
    />
  );
}

export function PinDots({ filled, shakeKey = 0 }: DotsProps) {
  const offset = useSharedValue(0);
  useEffect(() => {
    if (shakeKey > 0) {
      haptics.error();
      offset.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-6, { duration: 50 }),
        withTiming(0, { duration: 50 }),
      );
    }
  }, [shakeKey, offset]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return (
    <Animated.View
      style={[styles.dots, animated]}
      accessible
      accessibilityLabel={`${filled} of ${PIN_LENGTH} digits entered`}>
      {Array.from({ length: PIN_LENGTH }, (_, index) => (
        <Dot key={index} filled={index < filled} />
      ))}
    </Animated.View>
  );
}

type KeypadProps = {
  onDigit: (digit: string) => void;
  onDelete: () => void;
  disabled?: boolean;
};

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
];

export function Keypad({ onDigit, onDelete, disabled }: KeypadProps) {
  return (
    <View style={[styles.pad, disabled && styles.disabled]}>
      {ROWS.map(row => (
        <View key={row.join()} style={styles.row}>
          {row.map(key => {
            if (!key) {
              return <View key="blank" style={styles.key} />;
            }
            const isDelete = key === 'delete';
            return (
              <Pressable
                key={key}
                testID={`key-${key}`}
                accessibilityRole="button"
                accessibilityLabel={isDelete ? 'Delete' : key}
                disabled={disabled}
                onPressIn={() => {
                  haptics.tap();
                  return isDelete ? onDelete() : onDigit(key);
                }}
                pressedScale={0.92}
                style={styles.key}>
                {isDelete ? <Icon name="delete" /> : <AppText variant="key">{key}</AppText>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function usePinEntry(onComplete: (pin: string) => void) {
  const [pin, setPin] = useState('');
  const pinRef = useRef('');
  const completeRef = useRef(onComplete);
  useLayoutEffect(() => {
    completeRef.current = onComplete;
  });
  const update = useCallback((value: string) => {
    pinRef.current = value;
    setPin(value);
  }, []);
  const append = useCallback(
    (digit: string) => {
      if (pinRef.current.length >= PIN_LENGTH) {
        return;
      }
      const next = pinRef.current + digit;
      update(next);
      if (next.length === PIN_LENGTH) {
        setTimeout(() => completeRef.current(next), 120);
      }
    },
    [update],
  );
  const remove = useCallback(() => update(pinRef.current.slice(0, -1)), [update]);
  const clear = useCallback(() => update(''), [update]);
  return { pin, append, remove, clear };
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', gap: space.xl, justifyContent: 'center', paddingVertical: space.sm },
  dot: { width: size.pinDot, height: size.pinDot, borderRadius: size.pinDot / 2, borderWidth: 1.5 },
  pad: { gap: space.sm, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: space.sm },
  key: { width: 104, height: size.key, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
});
