import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Card } from '../../../components/ui';
import { formatPaise } from '../../../lib/format';
import { useCountUp } from '../../../lib/use-count-up';
import { radius, space, useTheme } from '../../../theme';
import { RewardSummary } from '../types';
import { CoinGlyph } from './CoinGlyph';

type Props = { summary: RewardSummary; onRedeem: () => void };

export function CoinsSummary({ summary, onRedeem }: Props) {
  const { colors } = useTheme();
  const shown = useCountUp(summary.coins);
  const short = Math.max(0, summary.minRedeemCoins - summary.coins);
  const progress = Math.min(1, summary.coins / summary.minRedeemCoins);
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <CoinGlyph size={28} />
        <AppText variant="amount" accessibilityLabel={`${summary.coins} coins`}>
          {shown.toLocaleString('en-IN')}
        </AppText>
        <AppText variant="bodyStrong" tone="fgMuted" style={styles.unit}>
          coins
        </AppText>
      </View>
      <AppText variant="caption" tone="fgMuted">
        Worth {summary.coinsValueDisplay} · {summary.minRedeemCoins} coins = {formatPaise(summary.minRedeemCoins * summary.coinValuePaise)}
      </AppText>
      {short > 0 ? (
        <View style={styles.progressBlock}>
          <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
            <View style={[styles.fill, { backgroundColor: colors.coin, width: `${progress * 100}%` }]} />
          </View>
          <AppText variant="caption" tone="fgMuted">
            {short} more coins to redeem. Every payment of ₹10 or more wins a card.
          </AppText>
        </View>
      ) : (
        <Button testID="redeem" label={`Redeem ${summary.coinsValueDisplay} to wallet`} icon="wallet" onPress={onRedeem} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  unit: { marginTop: space.sm },
  progressBlock: { gap: space.sm, marginTop: space.xs },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
});
