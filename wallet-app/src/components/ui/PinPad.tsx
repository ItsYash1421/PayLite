import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { PIN_LENGTH } from '../../lib/config';
import { radius, size, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';

type DotsProps = { filled: number; shakeKey?: number };

export function PinDots({ filled, shakeKey = 0 }: DotsProps) {
  const { colors } = useTheme();
  const offset = useSharedValue(0);
  useEffect(() => {
    if (shakeKey > 0) {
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
        <View
          key={index}
          style={[
            styles.dot,
            {
              borderColor: index < filled ? colors.fg : colors.line,
              backgroundColor: index < filled ? colors.fg : 'transparent',
            },
          ]}
        />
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
                onPress={() => (isDelete ? onDelete() : onDigit(key))}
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
  const [pin, setPin] = React.useState('');
  const append = (digit: string) => {
    setPin(current => {
      if (current.length >= PIN_LENGTH) {
        return current;
      }
      const next = current + digit;
      if (next.length === PIN_LENGTH) {
        setTimeout(() => onComplete(next), 120);
      }
      return next;
    });
  };
  const remove = () => setPin(current => current.slice(0, -1));
  const clear = () => setPin('');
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
