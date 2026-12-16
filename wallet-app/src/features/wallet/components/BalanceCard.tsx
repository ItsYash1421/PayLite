import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountText, AppText, Button, Card, Skeleton } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { space } from '../../../theme';
import { useWallet } from '../hooks';

type Props = { onScan: () => void; onAddMoney: () => void };

export function BalanceCard({ onScan, onAddMoney }: Props) {
  const wallet = useWallet();
  return (
    <Card style={styles.card}>
      <AppText variant="captionStrong" tone="fgMuted">
        Wallet balance
      </AppText>
      <View style={styles.amount}>
        {wallet.isPending ? (
          <Skeleton width={180} height={36} />
        ) : wallet.isError ? (
          <AppText variant="caption" tone="danger" accessibilityRole="alert">
            {errorMessage(wallet.error)}
          </AppText>
        ) : (
          <AmountText paise={wallet.data.balancePaise} />
        )}
      </View>
      <View style={styles.actions}>
        <Button testID="scan-and-pay" compact label="Scan & pay" icon="scan" onPress={onScan} />
        <Button testID="add-money" compact label="Add money" icon="plus" variant="secondary" onPress={onAddMoney} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs, padding: space.xl },
  amount: { minHeight: 40, justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space.md, paddingTop: space.md },
});
