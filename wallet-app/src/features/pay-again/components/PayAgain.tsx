import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Card, Pressable, QueryView, Skeleton } from '../../../components/ui';
import { formatRupeesShort } from '../../../lib/format';
import { space } from '../../../theme';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { Payee } from '../api';
import { usePayees } from '../hooks';

const BUBBLE_WIDTH = 84;

type Props = {
  canScan: boolean;
  onPay: (payee: Payee) => void;
  onScan: () => void;
};

function PayeeBubble({ payee, onPress }: { payee: Payee; onPress: () => void }) {
  return (
    <Pressable
      testID={`pay-again-${payee.handle}`}
      accessibilityRole="button"
      accessibilityLabel={`Pay ${payee.name} again. Last paid ${formatRupeesShort(payee.lastAmountPaise)}`}
      onPress={onPress}
      style={styles.bubble}>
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

export function PayAgain({ canScan, onPay, onScan }: Props) {
  const payees = usePayees(true);
  return (
    <QueryView
      query={payees}
      loading={
        <Card style={styles.card}>
          <Skeleton width={90} height={16} />
          <View style={styles.row}>
            {[0, 1, 2, 3].map(key => (
              <Skeleton key={key} width={48} height={48} round />
            ))}
          </View>
        </Card>
      }
      isEmpty={list => list.length === 0}
      empty={
        <PromoBanner
          testID="first-payment-banner"
          title="Make your first payment"
          body="Scan any GenzPay QR to pay. Payments of ₹10 or more win a reward card."
          art="SCAN"
          tone="NAVY"
          ctaLabel={canScan ? 'Scan & pay' : undefined}
          onPress={canScan ? onScan : undefined}
        />
      }>
      {list => (
        <Card style={styles.card} padded={false}>
          <AppText variant="label" accessibilityRole="header" style={styles.title}>
            Pay again
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {list.map(payee => (
              <PayeeBubble key={payee.merchantId} payee={payee} onPress={() => onPay(payee)} />
            ))}
          </ScrollView>
        </Card>
      )}
    </QueryView>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.md, paddingVertical: space.md + 2 },
  title: { fontSize: 15, paddingHorizontal: space.lg },
  row: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg },
  bubble: { width: BUBBLE_WIDTH, alignItems: 'center', gap: space.xs },
  name: { minHeight: 34 },
});
