import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '../../../components/ui';
import { formatPaise } from '../../../lib/format';
import { useCountUp } from '../../../lib/use-count-up';
import { radius, space, useTheme } from '../../../theme';
import { changeFrom, PERIOD_PHRASE } from '../present';
import { Spends } from '../types';

export function SpendTotal({ spends }: { spends: Spends }) {
  const { colors } = useTheme();
  const shown = useCountUp(spends.totalPaise);
  const change = changeFrom(spends.previousTotalPaise, spends.totalPaise);
  const up = change.direction === 'up';
  const showChange = change.direction === 'up' || change.direction === 'down';
  return (
    <View style={styles.box}>
      <AppText variant="amount" accessibilityLabel={`${formatPaise(spends.totalPaise)} spent`}>
        {formatPaise(shown)}
      </AppText>
      <View style={styles.meta}>
        <AppText variant="caption" tone="fgMuted">
          {spends.paymentCount === 1 ? '1 payment' : `${spends.paymentCount} payments`}
        </AppText>
        {showChange ? (
          <View
            style={[styles.pill, { backgroundColor: up ? colors.warningSoft : colors.successSoft }]}
            accessible
            accessibilityLabel={`${change.percent} percent ${up ? 'more' : 'less'} than ${PERIOD_PHRASE[spends.period]}`}>
            <Icon name={up ? 'arrowUp' : 'arrowDown'} tone={up ? 'warning' : 'success'} size={12} strokeWidth={2.6} />
            <AppText variant="micro" tone={up ? 'warning' : 'success'}>
              {change.percent}% vs {PERIOD_PHRASE[spends.period]}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, paddingHorizontal: space.sm, paddingVertical: space.xxs, borderRadius: radius.pill },
});
