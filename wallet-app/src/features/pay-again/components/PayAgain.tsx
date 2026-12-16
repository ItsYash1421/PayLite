import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, CardHeader, QueryView, Skeleton } from '../../../components/ui';
import { space } from '../../../theme';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { Payee } from '../api';
import { usePayees } from '../hooks';
import { NewShopRow } from './NewShopRow';
import { PayeeRow } from './PayeeRow';
import { NewShopTile, PayeeTile } from './PayeeTile';

const ROWS_UP_TO = 2;
const GRID_SLOTS = 8;

type Props = {
  canScan: boolean;
  onPay: (payee: Payee) => void;
  onScan: () => void;
  onHistory: () => void;
};

function PayeeRows({ payees, canScan, onPay, onScan }: Omit<Props, 'onHistory'> & { payees: Payee[] }) {
  return (
    <View>
      {payees.map((payee, index) => (
        <PayeeRow
          key={payee.merchantId}
          payee={payee}
          onPay={() => onPay(payee)}
          divider={canScan || index < payees.length - 1}
        />
      ))}
      {canScan ? <NewShopRow onPress={onScan} /> : null}
    </View>
  );
}

function PayeeGrid({ payees, canScan, onPay, onScan }: Omit<Props, 'onHistory'> & { payees: Payee[] }) {
  const shown = payees.slice(0, canScan ? GRID_SLOTS - 1 : GRID_SLOTS);
  return (
    <View style={styles.grid}>
      {shown.map(payee => (
        <PayeeTile key={payee.merchantId} payee={payee} onPress={() => onPay(payee)} />
      ))}
      {canScan ? <NewShopTile onPress={onScan} /> : null}
    </View>
  );
}

export function PayAgain({ canScan, onPay, onScan, onHistory }: Props) {
  const payees = usePayees(true);
  return (
    <QueryView
      query={payees}
      loading={
        <Card style={styles.loading}>
          <Skeleton width={90} height={16} />
          <Skeleton height={44} />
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
        <Card padded={false} style={styles.card}>
          <CardHeader title="Pay again" actionLabel="History" onAction={onHistory} />
          {list.length <= ROWS_UP_TO ? (
            <PayeeRows payees={list} canScan={canScan} onPay={onPay} onScan={onScan} />
          ) : (
            <PayeeGrid payees={list} canScan={canScan} onPay={onPay} onScan={onScan} />
          )}
        </Card>
      )}
    </QueryView>
  );
}

const styles = StyleSheet.create({
  card: { paddingBottom: space.xs },
  loading: { gap: space.md },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: space.md,
    paddingHorizontal: space.sm,
    paddingTop: space.md,
    paddingBottom: space.md,
  },
});
