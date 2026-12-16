import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, SharedValue, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Pressable } from '../../../components/ui';
import { space, useTheme } from '../../../theme';
import { CoinsChip } from '../../rewards/components/CoinsChip';

const FADE = 24;
const BAR_HEIGHT = 56;

type Props = {
  scrollY: SharedValue<number>;
  showAfter: number;
  pinned: boolean;
  name: string;
  showCoins: boolean;
  onOpenProfile: () => void;
  onOpenRewards: () => void;
};

export function PinnedHeader({ scrollY, showAfter, pinned, name, showCoins, onOpenProfile, onOpenRewards }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const look = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [showAfter - FADE, showAfter], [0, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollY.value, [showAfter - FADE, showAfter], [-6, 0], Extrapolation.CLAMP) },
    ],
  }));
  return (
    <Animated.View
      testID="pinned-header"
      pointerEvents={pinned ? 'box-none' : 'none'}
      accessibilityElementsHidden={!pinned}
      importantForAccessibility={pinned ? 'auto' : 'no-hide-descendants'}
      style={[
        styles.bar,
        { paddingTop: insets.top, backgroundColor: colors.surface, borderBottomColor: colors.line },
        look,
      ]}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${name}. Open profile`} onPress={onOpenProfile}>
          <Avatar name={name} tone="brand" />
        </Pressable>
        {showCoins ? <CoinsChip onPress={onOpenRewards} /> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  row: {
    height: BAR_HEIGHT,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
