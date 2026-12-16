import React, { useEffect } from 'react';
import { DimensionValue, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, space, useTheme } from '../../theme';

type Props = { width?: DimensionValue; height?: number; round?: boolean };

export function Skeleton({ width = '100%', height = 14, round }: Props) {
  const { colors } = useTheme();
  const opacity = useSharedValue(0.5);
  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [opacity]);
  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: round ? height / 2 : radius.sm, backgroundColor: colors.surface2 },
        animated,
      ]}
    />
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={40} height={40} round />
          <View style={styles.text}>
            <Skeleton width="60%" />
            <Skeleton width="35%" height={12} />
          </View>
          <Skeleton width={64} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, paddingHorizontal: space.lg },
  text: { flex: 1, gap: space.sm },
});
