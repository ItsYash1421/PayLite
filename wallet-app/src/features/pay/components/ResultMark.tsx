import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { haptics } from '../../../lib/haptics';
import { motion, useTheme } from '../../../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DISC = 88;
const CHECK = { d: 'M25 41 L36 52 L56 30', length: 48 };
const CROSS = { d: 'M29 29 L51 51 M51 29 L29 51', length: 64 };

export function ResultMark({ succeeded }: { succeeded: boolean }) {
  const { colors } = useTheme();
  const disc = useSharedValue(0);
  const draw = useSharedValue(0);
  const ripple = useSharedValue(0);
  const shake = useSharedValue(0);
  const glyph = succeeded ? CHECK : CROSS;
  useEffect(() => {
    disc.value = withSpring(1, motion.pop);
    draw.value = withDelay(180, withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) }));
    if (succeeded) {
      ripple.value = withDelay(120, withRepeat(withTiming(1, { duration: 1000, easing: Easing.out(Easing.quad) }), 2, false));
      haptics.success();
    } else {
      shake.value = withDelay(
        200,
        withSequence(
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(-5, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        ),
      );
      haptics.error();
    }
  }, [succeeded, disc, draw, ripple, shake]);
  const discStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: disc.value }] }));
  const rippleStyle = useAnimatedStyle(() => ({
    opacity: (1 - ripple.value) * 0.45,
    transform: [{ scale: 1 + ripple.value * 0.9 }],
  }));
  const stroke = useAnimatedProps(() => ({ strokeDashoffset: glyph.length * (1 - draw.value) }));
  const fill = succeeded ? colors.success : colors.danger;
  const ink = succeeded ? colors.onSuccess : colors.onDanger;
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="image"
      accessibilityLabel={succeeded ? 'Payment successful' : 'Payment failed'}>
      {succeeded ? <Animated.View style={[styles.ripple, { borderColor: fill }, rippleStyle]} /> : null}
      <Animated.View style={[styles.disc, { backgroundColor: fill }, discStyle]}>
        <Svg width={DISC} height={DISC} viewBox="0 0 80 80">
          <AnimatedPath
            d={glyph.d}
            stroke={ink}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={glyph.length}
            animatedProps={stroke}
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: DISC, height: DISC, alignItems: 'center', justifyContent: 'center' },
  ripple: { position: 'absolute', width: DISC, height: DISC, borderRadius: DISC / 2, borderWidth: 3 },
  disc: { width: DISC, height: DISC, borderRadius: DISC / 2, alignItems: 'center', justifyContent: 'center' },
});
