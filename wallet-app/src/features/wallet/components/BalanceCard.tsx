import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AmountText, AppText, Card, Icon, Pressable, Skeleton } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { haptics } from '../../../lib/haptics';
import { useCountUp } from '../../../lib/use-count-up';
import { size, space, useTheme } from '../../../theme';
import { useWallet } from '../hooks';

function CountingBalance({ paise }: { paise: number }) {
  const shown = useCountUp(paise);
  return <AmountText paise={shown} tone="onMark" />;
}

export function BalanceCard() {
  const wallet = useWallet();
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(false);
  const toggle = () => {
    haptics.select();
    setHidden(current => !current);
  };
  return (
    <Card style={[styles.card, { backgroundColor: colors.mark, borderColor: colors.mark }]}>
      <View style={styles.top}>
        <AppText variant="captionStrong" tone="onMarkMuted">
          Wallet balance
        </AppText>
        <Pressable
          testID="toggle-balance"
          accessibilityRole="button"
          accessibilityLabel={hidden ? 'Show balance' : 'Hide balance'}
          onPress={toggle}
          hitSlop={12}>
          <Icon name={hidden ? 'eye' : 'eyeOff'} tone="onMarkMuted" size={size.iconSmall} />
        </Pressable>
      </View>
      <View style={styles.amount}>
        {wallet.isPending ? (
          <Skeleton width={180} height={36} />
        ) : wallet.isError ? (
          <AppText variant="caption" tone="onMark" accessibilityRole="alert">
            {errorMessage(wallet.error)}
          </AppText>
        ) : hidden ? (
          <View style={styles.hidden} accessible accessibilityLabel="Balance hidden">
            <AppText variant="heading" tone="onMark">
              ₹
            </AppText>
            <AppText variant="amount" tone="onMark" style={styles.dots}>
              ••••••
            </AppText>
          </View>
        ) : (
          <CountingBalance paise={wallet.data.balancePaise} />
        )}
      </View>
      <AppText variant="caption" tone="onMarkMuted">
        GenzPay wallet · ready to pay
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.xs, padding: space.xl },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  amount: { minHeight: 44, justifyContent: 'center' },
  hidden: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dots: { letterSpacing: 2 },
});
