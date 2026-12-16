import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Sheet } from '../../../components/ui';
import { formatPaise } from '../../../lib/format';
import { space } from '../../../theme';
import { BannerArt } from '../../banners/components/BannerArt';
import { BANNER_TONES } from '../../banners/tones';

type Props = {
  visible: boolean;
  coins: number;
  valuePaise: number;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onRedeem: () => void;
};

export function RedeemSheet({ visible, coins, valuePaise, busy, error, onClose, onRedeem }: Props) {
  return (
    <Sheet visible={visible} onClose={onClose} dismissable={!busy}>
      <BannerArt art="WALLET" tone={BANNER_TONES.CYAN} size={64} />
      <View style={styles.copy}>
        <AppText variant="heading" align="center">
          Move {formatPaise(valuePaise)} to your wallet?
        </AppText>
        <AppText variant="caption" tone="fgMuted" align="center">
          {coins.toLocaleString('en-IN')} coins turn into wallet money you can spend at any shop. This can't be undone.
        </AppText>
        {error ? (
          <AppText variant="caption" tone="danger" align="center" accessibilityRole="alert">
            {error}
          </AppText>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Button testID="confirm-redeem" label={`Redeem ${coins.toLocaleString('en-IN')} coins`} loading={busy} onPress={onRedeem} />
        <Button label="Not now" variant="secondary" disabled={busy} onPress={onClose} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  copy: { gap: space.sm, alignItems: 'center' },
  actions: { alignSelf: 'stretch', gap: space.sm, paddingBottom: space.lg },
});
