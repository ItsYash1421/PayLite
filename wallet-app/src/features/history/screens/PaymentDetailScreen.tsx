import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  DetailRow,
  Header,
  QueryView,
  Screen,
  Skeleton,
  useToast,
} from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { formatDateTime, formatPaise, shortId } from '../../../lib/format';
import { space } from '../../../theme';
import { Timeline } from '../components/Timeline';
import { ReceiptAction, usePayment, useReceipt } from '../hooks';
import { counterparty, isTopUp, signedAmount, statusBadge } from '../present';
import { PaymentDetail } from '../types';

function rows(detail: PaymentDetail): { label: string; value: string }[] {
  const { payment } = detail;
  const list = [{ label: isTopUp(payment) ? 'Added on' : 'Paid on', value: formatDateTime(payment.createdAt) }];
  if (isTopUp(payment)) {
    list.push({ label: 'Paid with', value: 'Razorpay' });
  } else {
    list.push({ label: 'Paid from', value: 'GenzPay wallet' });
  }
  if (payment.refundedPaise > 0) {
    list.push({ label: 'Refunded to wallet', value: formatPaise(payment.refundedPaise) });
  }
  if (payment.description) {
    list.push({ label: 'Note', value: payment.description });
  }
  if (payment.failureMessage) {
    list.push({ label: 'Reason', value: payment.failureMessage });
  }
  list.push({ label: 'Transaction ID', value: shortId(payment.id) });
  return list;
}

function ReceiptActions({ paymentId }: { paymentId: string }) {
  const receipt = useReceipt(paymentId);
  const toast = useToast();
  const [running, setRunning] = useState<ReceiptAction | null>(null);
  const run = (action: ReceiptAction) => {
    setRunning(action);
    receipt.mutate(action, {
      onSuccess: place => (place ? toast(`Receipt saved to ${place}`, 'success') : undefined),
      onError: error => toast(errorMessage(error), 'danger'),
      onSettled: () => setRunning(null),
    });
  };
  return (
    <View style={styles.actions}>
      <Button
        testID="share-receipt"
        label="Share"
        icon="share"
        variant="secondary"
        compact
        loading={running === 'share'}
        disabled={running !== null}
        onPress={() => run('share')}
      />
      <Button
        testID="save-receipt"
        label="Save PDF"
        icon="download"
        compact
        loading={running === 'save'}
        disabled={running !== null}
        onPress={() => run('save')}
      />
    </View>
  );
}

export function PaymentDetailScreen({ navigation, route }: MainScreenProps<'PaymentDetail'>) {
  const query = usePayment(route.params.paymentId);
  return (
    <Screen
      scroll
      footer={query.data ? <ReceiptActions paymentId={route.params.paymentId} /> : null}
      header={
        <Header title={query.data && isTopUp(query.data.payment) ? 'Added money' : 'Payment'} onBack={navigation.goBack} />
      }>
      <QueryView
        query={query}
        loading={
          <Card style={styles.summary}>
            <Skeleton width={48} height={48} round />
            <Skeleton width={160} />
            <Skeleton width={120} height={32} />
          </Card>
        }>
        {detail => {
          const { payment } = detail;
          const amount = signedAmount(payment);
          const badge = statusBadge(payment.status);
          const title = counterparty(payment);
          const details = rows(detail);
          return (
            <View style={styles.stack}>
              <Card style={styles.summary}>
                {isTopUp(payment) ? <Avatar icon="arrowDown" tone="success" large /> : <Avatar name={title} large />}
                <AppText variant="headline">{title}</AppText>
                <AppText variant="amount" tone={amount.tone === 'fgMuted' ? 'fg' : amount.tone}>
                  {amount.text}
                </AppText>
                <Badge label={badge.label} tone={badge.tone} />
              </Card>
              <Card style={styles.details}>
                {details.map((row, index) => (
                  <DetailRow key={row.label} label={row.label} value={row.value} last={index === details.length - 1} />
                ))}
              </Card>
              <Timeline detail={detail} />
            </View>
          );
        }}
      </QueryView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space.lg },
  summary: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
  details: { paddingVertical: space.xs },
  actions: { flexDirection: 'row', gap: space.md },
});
