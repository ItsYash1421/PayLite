import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Icon } from '../../../components/ui';
import { space } from '../../../theme';

type Props = { name: string; address: string };

export function MerchantSummary({ name, address }: Props) {
  return (
    <View style={styles.row}>
      <Avatar name={name} large />
      <View style={styles.text}>
        <View style={styles.name}>
          <AppText variant="headline" numberOfLines={1} style={styles.shrink}>
            {name}
          </AppText>
          <Icon name="shield" tone="success" size={18} />
        </View>
        <AppText variant="caption" tone="fgMuted" numberOfLines={1}>
          {address}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1, gap: space.xxs },
  name: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  shrink: { flexShrink: 1 },
});
