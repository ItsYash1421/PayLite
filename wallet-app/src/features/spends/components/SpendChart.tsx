import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { AppText, Pressable } from '../../../components/ui';
import { haptics } from '../../../lib/haptics';
import { motion, radius, space, useTheme } from '../../../theme';
import { bucketLabel, showLabel } from '../present';
import { SpendBucket, SpendPeriod } from '../types';

const CHART_HEIGHT = 150;
const MIN_BAR = 4;

type BarProps = {
  ratio: number;
  index: number;
  selected: boolean;
  empty: boolean;
  label: string | null;
  accessibilityLabel: string;
  onPress: () => void;
};

function Bar({ ratio, index, selected, empty, label, accessibilityLabel, onPress }: BarProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const height = useSharedValue(reducedMotion ? ratio : 0);
  useEffect(() => {
    height.value = reducedMotion ? ratio : withDelay(Math.min(index, 12) * 18, withSpring(ratio, motion.settle));
  }, [ratio, index, height, reducedMotion]);
  const grow = useAnimatedStyle(() => ({ height: Math.max(MIN_BAR, height.value * CHART_HEIGHT) }));
  const fill = empty ? colors.surface2 : selected ? colors.accent : colors.chart;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      pressedScale={0.94}
      style={styles.column}>
      <View style={styles.slot}>
        <Animated.View style={[styles.bar, { backgroundColor: fill }, grow]} />
      </View>
      <AppText variant="micro" tone={selected ? 'fg' : 'fgMuted'} numberOfLines={1} style={styles.label}>
        {label ?? ' '}
      </AppText>
    </Pressable>
  );
}

type Props = {
  buckets: SpendBucket[];
  period: SpendPeriod;
  selected: number;
  onSelect: (index: number) => void;
  describe: (bucket: SpendBucket) => string;
};

export function SpendChart({ buckets, period, selected, onSelect, describe }: Props) {
  const max = Math.max(...buckets.map(bucket => bucket.totalPaise), 1);
  return (
    <View style={styles.chart} accessibilityLabel="Spends chart">
      {buckets.map((bucket, index) => (
        <Bar
          key={bucket.start}
          index={index}
          ratio={bucket.totalPaise / max}
          empty={bucket.totalPaise === 0}
          selected={index === selected}
          label={showLabel(index, buckets.length, period) ? bucketLabel(bucket, period) : null}
          accessibilityLabel={describe(bucket)}
          onPress={() => {
            haptics.select();
            onSelect(index);
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  column: { flex: 1, alignItems: 'center', gap: space.xs + 2 },
  slot: { height: CHART_HEIGHT, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  bar: { width: '78%', maxWidth: 28, borderRadius: radius.sm - 2 },
  label: { fontSize: 10 },
});
