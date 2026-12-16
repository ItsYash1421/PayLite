import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, PillButton } from '../../../components/ui';
import { formatRupeesShort } from '../../../lib/format';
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
  const redeemValue = formatRupeesShort(summary.minRedeemCoins * summary.coinValuePaise);
  return (
    <View style={[styles.card, { backgroundColor: colors.mark }]}>
      <AppText variant="caption" tone="onMarkMuted">
        Your coins
      </AppText>
      <View style={styles.row}>
        <CoinGlyph size={30} />
        <AppText variant="amount" tone="onMark" accessibilityLabel={`${summary.coins} coins`}>
          {shown.toLocaleString('en-IN')}
        </AppText>
        <AppText variant="body" tone="onMarkMuted" style={styles.unit}>
          coins · worth {summary.coinsValueDisplay}
        </AppText>
      </View>
      {short > 0 ? (
        <View style={styles.progress}>
          <View
            style={[styles.track, { backgroundColor: colors.onMarkSoft }]}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: summary.minRedeemCoins, now: summary.coins }}>
            <View style={[styles.fill, { backgroundColor: colors.coin, width: `${progress * 100}%` }]} />
          </View>
          <View style={styles.legend}>
            <AppText variant="micro" tone="onMarkMuted">
              {summary.coins} of {summary.minRedeemCoins}
            </AppText>
            <AppText variant="micro" tone="onMarkMuted">
              {short} more to redeem {redeemValue}
            </AppText>
          </View>
        </View>
      ) : (
        <PillButton
          testID="redeem"
          tone="light"
          block
          label={`Redeem ${summary.coinsValueDisplay} to wallet`}
          onPress={onRedeem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: space.lg + 2, gap: space.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  unit: { marginTop: space.sm, flexShrink: 1 },
  progress: { gap: space.sm, marginTop: space.xs },
  track: { height: 8, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill },
  legend: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm },
});
