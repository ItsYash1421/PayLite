import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon, ListItem } from '../../../components/ui';
import { radius, size, useTheme } from '../../../theme';

export function NewShopRow({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <ListItem
      testID="pay-again-new-shop"
      title="Pay a new shop"
      subtitle="Scan any GenzPay QR"
      leading={
        <View style={[styles.disc, { backgroundColor: colors.surface2 }]}>
          <Icon name="scan" tone="accentStrong" size={20} />
        </View>
      }
      onPress={onPress}
      chevron
    />
  );
}

const styles = StyleSheet.create({
  disc: { width: size.avatar, height: size.avatar, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
