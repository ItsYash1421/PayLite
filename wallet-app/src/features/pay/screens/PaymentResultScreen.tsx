import React from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import { AppText, Button, Card, DetailRow, Reveal, Screen } from '../../../components/ui';
import { formatDateTime, formatPaise, shortId } from '../../../lib/format';
import { useCountUp } from '../../../lib/use-count-up';
import { space } from '../../../theme';
import { useFlags } from '../../app-config/hooks';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { PaymentResponse } from '../../history/types';
import { useWallet } from '../../wallet/hooks';
import { ResultMark } from '../components/ResultMark';

function PaidAmount({ paise }: { paise: number }) {
  const shown = useCountUp(paise);
  return (
    <AppText variant="title" align="center" accessibilityRole="header" accessibilityLabel={`${formatPaise(paise)} paid`}>
      {formatPaise(shown)} paid
    </AppText>
  );
}

function receiptText(payment: PaymentResponse, merchant: string) {
  return [
    `Paid ${formatPaise(payment.amountPaise)} to ${merchant} with GenzPay`,
    formatDateTime(payment.createdAt),
    `Transaction ID ${shortId(payment.id)}`,
  ].join('\n');
}

export function PaymentResultScreen({ navigation, route }: MainScreenProps<'PaymentResult'>) {
  const { payment } = route.params;
  const wallet = useWallet();
  const flags = useFlags();
  const rewardCardId = flags.REWARDS ? payment.rewardCardId : undefined;
  const succeeded = payment.status === 'SUCCEEDED';
  const merchant = payment.merchantName ?? 'the merchant';
  const done = () => navigation.popTo('Tabs', { screen: 'Home' });
  const insufficient = payment.failureCode === 'INSUFFICIENT_FUNDS';
  const share = () => Share.share({ message: receiptText(payment, merchant) });
  const rows = [
    { label: 'Date', value: formatDateTime(payment.createdAt) },
    { label: 'Paid from', value: 'GenzPay wallet' },
    { label: 'Transaction ID', value: shortId(payment.id) },
    { label: 'Balance left', value: wallet.data ? formatPaise(wallet.data.balancePaise) : '…' },
  ];
  return (
    <Screen
      background="surface"
      scroll
      footer={
        <>
          {succeeded ? <Button testID="share-receipt" label="Share receipt" icon="share" variant="secondary" onPress={share} /> : null}
          {!succeeded && insufficient ? (
            <Button label="Add money" onPress={() => navigation.replace('AddMoney')} />
          ) : null}
          <Button testID="done" label="Done" variant={!succeeded && insufficient ? 'secondary' : 'primary'} onPress={done} />
        </>
      }>
      <View style={styles.body} accessibilityLiveRegion="polite">
        <View style={styles.mark}>
          <ResultMark succeeded={succeeded} />
        </View>
        <Reveal index={3} style={styles.heading}>
          {succeeded ? (
            <>
              <PaidAmount paise={payment.amountPaise} />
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
        </Reveal>
        {succeeded ? (
          <Reveal index={5} style={styles.receipt}>
            <Card padded={false} style={styles.receiptCard}>
              {rows.map((row, index) => (
                <DetailRow key={row.label} label={row.label} value={row.value} last={index === rows.length - 1} />
              ))}
            </Card>
          </Reveal>
        ) : null}
        {succeeded && rewardCardId ? (
          <Reveal index={6} style={styles.reward}>
            <PromoBanner
              testID="won-reward"
              title="You won a reward card"
              body="Reveal it to see how many coins this payment earned."
              art="GIFT"
              tone="AMBER"
              ctaLabel="Reveal now"
              onPress={() => navigation.replace('Rewards', { revealCardId: rewardCardId })}
            />
          </Reveal>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space.sm, paddingTop: space.xxxl, paddingHorizontal: space.sm },
  mark: { marginBottom: space.xl },
  heading: { alignItems: 'center', gap: space.xs },
  receipt: { alignSelf: 'stretch', marginTop: space.xxl },
  reward: { alignSelf: 'stretch', marginTop: space.md },
  receiptCard: { paddingVertical: space.xs, paddingHorizontal: space.lg },
});
