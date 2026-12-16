import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '../../../components/ui';
import { formatDateTime } from '../../../lib/format';
import { space, useTheme } from '../../../theme';
import { eventTitle, eventTone } from '../present';
import { PaymentDetail } from '../types';

export function Timeline({ detail }: { detail: PaymentDetail }) {
  const { colors } = useTheme();
  const events = detail.timeline.filter(event => event.type !== 'NOTE' || event.detail);
  return (
    <Card style={styles.card}>
      <AppText variant="label" style={styles.heading} accessibilityRole="header">
        Timeline
      </AppText>
      {events.map(event => (
        <View key={event.sequence} style={styles.row}>
          <View style={[styles.dot, { backgroundColor: colors[eventTone(event)] }]} />
          <View style={styles.text}>
            <AppText variant="bodyStrong" style={styles.title}>
              {eventTitle(event, detail.payment)}
            </AppText>
            {event.detail && event.type !== 'CREATED' ? (
              <AppText variant="caption" tone="fgMuted">
                {event.detail}
              </AppText>
            ) : null}
            <AppText variant="caption" tone="fgMuted">
              {formatDateTime(event.createdAt)}
            </AppText>
          </View>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md + 2 },
  heading: { fontSize: 15 },
  row: { flexDirection: 'row', gap: space.md },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  text: { flex: 1, gap: space.xxs },
  title: { fontSize: 14 },
});
