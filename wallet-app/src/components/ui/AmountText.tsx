import React from 'react';
import { StyleSheet, View } from 'react-native';
import { splitPaise } from '../../lib/format';
import { Palette, space } from '../../theme';
import { AppText } from './AppText';

type Props = {
  paise: number;
  size?: 'amount' | 'display';
  sign?: '+' | '−';
  tone?: keyof Palette;
  showFraction?: boolean;
};

export function AmountText({ paise, size = 'amount', sign, tone = 'fg', showFraction = true }: Props) {
  const { whole, fraction } = splitPaise(paise);
  const symbolVariant = size === 'display' ? 'amount' : 'heading';
  const label = `${sign ?? ''}₹${whole}${showFraction ? `.${fraction}` : ''}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <AppText variant={symbolVariant} tone={tone === 'fg' ? 'fgMuted' : tone} style={styles.symbol}>
        {sign ?? ''}₹
      </AppText>
      <AppText variant={size} tone={tone}>
        {whole}
        {showFraction ? `.${fraction}` : ''}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  symbol: { marginTop: 2 },
});
