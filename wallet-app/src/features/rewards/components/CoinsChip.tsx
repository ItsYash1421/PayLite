import React from 'react';
import { StyleSheet } from 'react-native';
import { AppText, Pressable } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';
import { useRewardSummary } from '../hooks';
import { CoinGlyph } from './CoinGlyph';

export function CoinsChip({ onPress, onHero = false }: { onPress: () => void; onHero?: boolean }) {
  const { colors } = useTheme();
  const summary = useRewardSummary();
  const coins = summary.data?.coins;
  return (
    <Pressable
      testID="coins-chip"
      accessibilityRole="button"
      accessibilityLabel={coins === undefined ? 'Rewards' : `${coins} coins. Open rewards`}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: onHero ? colors.heroScrim : colors.warningSoft }]}>
      <CoinGlyph />
      <AppText variant="label" tone={onHero ? 'onMark' : 'fg'}>
        {coins === undefined ? '–' : coins.toLocaleString('en-IN')}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    paddingLeft: space.sm,
    paddingRight: space.md,
    paddingVertical: space.xs + 2,
    borderRadius: radius.pill,
  },
});
