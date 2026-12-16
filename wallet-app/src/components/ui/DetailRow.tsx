import React from 'react';
import { StyleSheet, View } from 'react-native';
import { space, useTheme } from '../../theme';
import { AppText } from './AppText';

type Props = { label: string; value: string; last?: boolean };

export function DetailRow({ label, value, last }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, !last && [styles.divider, { borderBottomColor: colors.line }]]}>
      <AppText variant="body" tone="fgMuted" style={styles.label}>
        {label}
      </AppText>
      <AppText variant="bodyStrong" style={styles.value} selectable>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  divider: { borderBottomWidth: 1 },
  label: { flex: 1, fontSize: 14 },
  value: { fontSize: 14, textAlign: 'right', flexShrink: 1 },
});
