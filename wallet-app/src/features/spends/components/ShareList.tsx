import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../../components/ui';
import { formatPaise } from '../../../lib/format';
import { radius, space, useTheme } from '../../../theme';
import { shareOf } from '../present';

export type ShareRow = { key: string; title: string; subtitle: string; totalPaise: number };

export function ShareList({ rows, total }: { rows: ShareRow[]; total: number }) {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {rows.map(row => {
        const share = shareOf(row.totalPaise, total);
        return (
          <View key={row.key} style={styles.row} accessible accessibilityLabel={`${row.title}, ${formatPaise(row.totalPaise)}, ${share} percent`}>
            <View style={styles.top}>
              <View style={styles.name}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {row.title}
                </AppText>
                <AppText variant="caption" tone="fgMuted">
                  {row.subtitle}
                </AppText>
              </View>
              <View style={styles.amount}>
                <AppText variant="label">{formatPaise(row.totalPaise)}</AppText>
                <AppText variant="caption" tone="fgMuted">
                  {share}%
                </AppText>
              </View>
            </View>
            <View style={[styles.track, { backgroundColor: colors.surface2 }]}>
              <View style={[styles.fill, { backgroundColor: colors.accent, width: `${Math.max(share, 2)}%` }]} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  row: { gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  name: { flex: 1, gap: space.xxs },
  amount: { alignItems: 'flex-end', gap: space.xxs },
  track: { height: 6, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill },
});
