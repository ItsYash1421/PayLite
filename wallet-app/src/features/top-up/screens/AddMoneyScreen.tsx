import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import { AppText, Button, Header, Icon, Pressable, Screen, useToast } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { MAX_AMOUNT_PAISE } from '../../../lib/config';
import { formatPaise, formatRupeesShort, parseRupeesToPaise } from '../../../lib/format';
import { radius, space, useTheme } from '../../../theme';
import { AmountField } from '../../pay/components/AmountField';
import { useWallet } from '../../wallet/hooks';
import { useAddMoney } from '../hooks';
import { CheckoutCancelled } from '../razorpay';
import { FeatureGate } from '../../app-config/components/FeatureGate';

const QUICK_AMOUNTS = [20_000, 50_000, 100_000, 200_000];

function AddMoneyContent({ navigation }: MainScreenProps<'AddMoney'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const wallet = useWallet();
  const addMoney = useAddMoney();
  const [amount, setAmount] = useState('');
  const amountPaise = parseRupeesToPaise(amount);
  const tooMuch = amountPaise !== null && amountPaise > MAX_AMOUNT_PAISE;
  const failure = addMoney.error;

  const submit = () => {
    if (amountPaise === null || tooMuch) {
      return;
    }
    addMoney.mutate(amountPaise, {
      onSuccess: payment => {
        toast(`${formatPaise(payment.amountPaise)} added to your wallet`, 'success');
        navigation.goBack();
      },
    });
  };

  return (
    <Screen
      background="surface"
      padded={false}
      footer={
        <>
          <View style={[styles.note, { backgroundColor: colors.surface2 }]}>
            <Icon name="shield" tone="success" size={20} />
            <AppText variant="caption" tone="fgMuted" style={styles.noteText}>
              Paid securely through Razorpay. Money shows up in your wallet right away.
            </AppText>
          </View>
          <Button
            testID="add"
            label={amountPaise && !tooMuch ? `Add ${formatRupeesShort(amountPaise)}` : 'Add money'}
            onPress={submit}
            loading={addMoney.isPending}
            disabled={amountPaise === null || tooMuch}
          />
        </>
      }>
      <Header title="Add money" onBack={navigation.goBack} />
      <View style={styles.body}>
        <AppText variant="captionStrong" tone="fgMuted">
          Enter amount
        </AppText>
        <AmountField testID="amount" value={amount} onChange={setAmount} autoFocus />
        <AppText variant="caption" tone={tooMuch ? 'danger' : 'fgMuted'}>
          {tooMuch
            ? `You can add up to ${formatRupeesShort(MAX_AMOUNT_PAISE)} at a time`
            : wallet.data
              ? `Balance ${formatPaise(wallet.data.balancePaise)}`
              : ' '}
        </AppText>
        <View style={styles.chips}>
          {QUICK_AMOUNTS.map(paise => {
            const selected = amountPaise === paise;
            return (
              <Pressable
                key={paise}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setAmount(String(paise / 100))}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected ? colors.accentSoft : colors.surface,
                    borderColor: selected ? colors.accent : colors.line,
                  },
                ]}>
                <AppText variant="label" tone={selected ? 'accentStrong' : 'fg'}>
                  {formatRupeesShort(paise)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        {failure ? (
          <AppText
            variant="caption"
            tone={failure instanceof CheckoutCancelled ? 'fgMuted' : 'danger'}
            align="center"
            accessibilityRole="alert">
            {errorMessage(failure)}
          </AppText>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', gap: space.lg, paddingTop: space.xxxl, paddingHorizontal: space.xxl },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  chip: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill, borderWidth: 1 },
  note: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
  noteText: { flex: 1 },
});

export function AddMoneyScreen(props: MainScreenProps<'AddMoney'>) {
  return (
    <FeatureGate feature="ADD_MONEY" title="Add money" icon="plus" message="Adding money is switched off for a little while. Your balance is safe." onBack={props.navigation.goBack}>
      <AddMoneyContent {...props} />
    </FeatureGate>
  );
}
