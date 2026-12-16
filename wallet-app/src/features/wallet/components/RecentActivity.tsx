import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, EmptyState, Pressable, QueryView, SkeletonRows } from '../../../components/ui';
import { space } from '../../../theme';
import { PaymentRow } from '../../history/components/PaymentRow';
import { useRecentPayments } from '../../history/hooks';

type Props = { onOpen: (paymentId: string) => void; onSeeAll: () => void; onAddMoney: () => void };

export function RecentActivity({ onOpen, onSeeAll, onAddMoney }: Props) {
  const recent = useRecentPayments();
  return (
    <Card padded={false}>
      <View style={styles.header}>
        <AppText variant="label" style={styles.title} accessibilityRole="header">
          Recent activity
        </AppText>
        <Pressable accessibilityRole="button" onPress={onSeeAll} hitSlop={8}>
          <AppText variant="label" tone="accentStrong">
            See all
          </AppText>
        </Pressable>
      </View>
      <QueryView
        query={recent}
        loading={<SkeletonRows count={3} />}
        isEmpty={page => page.items.length === 0}
        empty={
          <EmptyState
            icon="wallet"
            title="No payments yet"
            message="Add money to your wallet, then scan any GenzPay QR to pay."
            actionLabel="Add money"
            onAction={onAddMoney}
          />
        }>
        {page => (
          <View>
            {page.items.map((payment, index) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                divider={index < page.items.length - 1}
                onPress={() => onOpen(payment.id)}
              />
            ))}
          </View>
        )}
      </QueryView>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingTop: space.md + 2, paddingBottom: space.xs },
  title: { flex: 1, fontSize: 15 },
});
