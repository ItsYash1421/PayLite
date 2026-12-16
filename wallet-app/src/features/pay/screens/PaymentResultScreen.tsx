import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import { AppText, Avatar, Button, Card, DetailRow, Screen } from '../../../components/ui';
import { formatDateTime, formatPaise, shortId } from '../../../lib/format';
import { space } from '../../../theme';
import { useWallet } from '../../wallet/hooks';

export function PaymentResultScreen({ navigation, route }: MainScreenProps<'PaymentResult'>) {
  const { payment } = route.params;
  const wallet = useWallet();
  const succeeded = payment.status === 'SUCCEEDED';
  const merchant = payment.merchantName ?? 'the merchant';
  const done = () => navigation.popTo('Tabs', { screen: 'Home' });
  const insufficient = payment.failureCode === 'INSUFFICIENT_FUNDS';
  const rows = [
    { label: 'Date', value: formatDateTime(payment.createdAt) },
    { label: 'Paid from', value: 'GenzPay wallet' },
    { label: 'Transaction ID', value: shortId(payment.id) },
    { label: 'Balance left', value: wallet.data ? formatPaise(wallet.data.balancePaise) : '…' },
  ];
  return (
    <Screen
      background="surface"
      footer={
        <>
          {!succeeded && insufficient ? (
            <Button label="Add money" onPress={() => navigation.replace('AddMoney')} />
          ) : null}
          <Button testID="done" label="Done" variant={!succeeded && insufficient ? 'secondary' : 'primary'} onPress={done} />
        </>
      }>
      <View style={styles.body} accessibilityLiveRegion="polite">
        <View style={styles.icon}>
          <Avatar icon={succeeded ? 'check' : 'alert'} tone={succeeded ? 'success' : 'accent'} large />
        </View>
        {succeeded ? (
          <>
            <AppText variant="title" align="center" accessibilityRole="header">
              {formatPaise(payment.amountPaise)} paid
            </AppText>
            <AppText variant="body" tone="fgMuted" align="center">
              to {merchant}
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="title" align="center" accessibilityRole="header">
              Payment failed
            </AppText>
            <AppText variant="body" tone="fgMuted" align="center">
              {payment.failureMessage ?? 'No money left your wallet.'}
            </AppText>
          </>
        )}
        {succeeded ? (
          <Card style={styles.receipt}>
            {rows.map((row, index) => (
              <DetailRow key={row.label} label={row.label} value={row.value} last={index === rows.length - 1} />
            ))}
          </Card>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space.sm, paddingTop: 72, paddingHorizontal: space.sm },
  icon: { transform: [{ scale: 1.5 }], marginBottom: space.xxl },
  receipt: { alignSelf: 'stretch', marginTop: space.xxl, paddingVertical: space.xs },
});
