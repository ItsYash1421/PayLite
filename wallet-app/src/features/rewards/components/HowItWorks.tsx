import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Icon } from '../../../components/ui';
import { formatRupeesShort } from '../../../lib/format';
import { Palette, radius, size, space, useTheme } from '../../../theme';
import { CoinGlyph } from './CoinGlyph';

type Step = { key: string; title: string; detail: string; fill: keyof Palette; glyph: React.ReactNode };

type Props = { minRedeemCoins: number; redeemValuePaise: number };

export function HowItWorks({ minRedeemCoins, redeemValuePaise }: Props) {
  const { colors } = useTheme();
  const steps: Step[] = [
    {
      key: 'pay',
      title: 'Pay ₹10+',
      detail: 'at any shop',
      fill: 'accentSoft',
      glyph: <Icon name="scan" tone="accentStrong" size={20} />,
    },
    { key: 'reveal', title: 'Reveal', detail: 'a reward card', fill: 'warningSoft', glyph: <Icon name="gift" tone="warning" size={20} /> },
    {
      key: 'redeem',
      title: `${minRedeemCoins} coins`,
      detail: `= ${formatRupeesShort(redeemValuePaise)} in wallet`,
      fill: 'warningSoft',
      glyph: <CoinGlyph size={20} />,
    },
  ];
  return (
    <Card style={styles.card}>
      {steps.map(step => (
        <View key={step.key} style={styles.step}>
          <View style={[styles.disc, { backgroundColor: colors[step.fill] }]}>{step.glyph}</View>
          <AppText variant="captionStrong" align="center">
            {step.title}
          </AppText>
          <AppText variant="micro" tone="fgMuted" align="center">
            {step.detail}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', paddingHorizontal: space.sm, paddingVertical: space.lg },
  step: { flex: 1, alignItems: 'center', gap: space.xxs },
  disc: {
    width: size.avatar,
    height: size.avatar,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xs,
  },
});
