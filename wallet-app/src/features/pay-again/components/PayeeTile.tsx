import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Icon, Pressable } from '../../../components/ui';
import { formatRupeesShort } from '../../../lib/format';
import { radius, size, space, useTheme } from '../../../theme';
import { Payee } from '../api';

export function PayeeTile({ payee, onPress }: { payee: Payee; onPress: () => void }) {
  return (
    <Pressable
      testID={`pay-again-${payee.handle}`}
      accessibilityRole="button"
      accessibilityLabel={`Pay ${payee.name} again. Last paid ${formatRupeesShort(payee.lastAmountPaise)}`}
      onPress={onPress}
      style={styles.tile}>
      <Avatar name={payee.name} tone="accent" large />
      <AppText variant="captionStrong" numberOfLines={2} align="center" style={styles.name}>
        {payee.name}
      </AppText>
      <AppText variant="micro" tone="fgMuted" numberOfLines={1}>
        {formatRupeesShort(payee.lastAmountPaise)}
      </AppText>
    </Pressable>
  );
}

export function NewShopTile({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID="pay-again-new-shop"
      accessibilityRole="button"
      accessibilityLabel="Pay a new shop. Scan any GenzPay QR"
      onPress={onPress}
      style={styles.tile}>
      <View style={[styles.dashed, { borderColor: colors.fgMuted }]}>
        <Icon name="scan" tone="accentStrong" size={22} />
      </View>
      <AppText variant="captionStrong" align="center" style={styles.name}>
        New shop
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { width: '25%', alignItems: 'center', gap: space.xs, paddingHorizontal: space.xxs },
  name: { minHeight: 36 },
  dashed: {
    width: size.avatarLarge,
    height: size.avatarLarge,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
