import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import { useMainNavigation } from '../../../app/navigation/use-main-navigation';
import { AppText, Button, EmptyState, Header, Pressable, QueryView, Screen, Skeleton } from '../../../components/ui';
import { errorMessage, isApiError } from '../../../lib/api-client';
import { MAX_AMOUNT_PAISE } from '../../../lib/config';
import { formatPaise, formatRupeesShort, parseRupeesToPaise } from '../../../lib/format';
import { normalizeAddress } from '../../../lib/qr';
import { fontFamily, radius, space, useTheme } from '../../../theme';
import { useRefreshMoney, useWallet } from '../../wallet/hooks';
import { Merchant } from '../api';
import { AmountField } from '../components/AmountField';
import { MerchantSummary } from '../components/MerchantSummary';
import { PinSheet } from '../components/PinSheet';
import { useMerchant, usePay } from '../hooks';
import { FeatureGate } from '../../app-config/components/FeatureGate';

function PayContent({ navigation, route }: MainScreenProps<'Pay'>) {
  const address = normalizeAddress(route.params.pa ?? '');
  const merchant = useMerchant(address);
  return (
    <Screen background="surface" padded={false}>
      <Header title="Pay" onBack={navigation.goBack} />
      {address === null ? (
        <ScanAgain
          title="This isn't a GenzPay QR"
          message="Ask the shop for their GenzPay QR or handle."
          onScan={() => navigation.replace('Scan')}
        />
      ) : (
        <QueryView
          query={merchant}
          notFound={
            <ScanAgain
              title="Shop not found"
              message={`No active shop uses ${address}. Check the handle or scan their QR.`}
              onScan={() => navigation.replace('Scan')}
            />
          }
          loading={
            <View style={styles.loading}>
              <Skeleton width={48} height={48} round />
              <Skeleton width="60%" height={18} />
            </View>
          }>
          {found => <PayForm merchant={found} />}
        </QueryView>
      )}
    </Screen>
  );
}

function ScanAgain({ title, message, onScan }: { title: string; message: string; onScan: () => void }) {
  return <EmptyState icon="alert" tone="danger" title={title} message={message} actionLabel="Scan again" onAction={onScan} />;
}

function PayForm({ merchant }: { merchant: Merchant }) {
  const { colors } = useTheme();
  const navigation = useMainNavigation();
  const wallet = useWallet();
  const refreshMoney = useRefreshMoney();
  const payment = usePay();
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [failures, setFailures] = useState(0);
  const amountPaise = parseRupeesToPaise(amount);
  const balance = wallet.data?.balancePaise;
  const tooMuch = amountPaise !== null && amountPaise > MAX_AMOUNT_PAISE;
  const short = amountPaise !== null && balance !== undefined && amountPaise > balance;
  const ready = amountPaise !== null && !tooMuch && !short && !wallet.isPending;

  const submit = (pin: string) => {
    if (amountPaise === null) {
      return;
    }
    payment.mutate(
      { merchantId: merchant.id, amountPaise, description: note.trim() || undefined, pin },
      {
        onSuccess: result => {
          setSheetOpen(false);
          refreshMoney();
          navigation.replace('PaymentResult', { payment: result });
        },
        onError: caught => {
          setFailures(value => value + 1);
          if (isApiError(caught) && caught.code === 'PIN_LOCKED') {
            setLocked(true);
          }
          setPinError(errorMessage(caught));
        },
      },
    );
  };

  const openSheet = () => {
    setPinError(null);
    setSheetOpen(true);
  };

  return (
    <View style={styles.form}>
      <View style={styles.body}>
        <MerchantSummary name={merchant.name} address={merchant.paymentAddress} />
        <View style={styles.amount}>
          <AmountField testID="amount" value={amount} onChange={setAmount} autoFocus />
          {tooMuch ? (
            <AppText variant="caption" tone="danger" accessibilityRole="alert">
              You can pay up to {formatRupeesShort(MAX_AMOUNT_PAISE)} at a time
            </AppText>
          ) : short ? (
            <View style={styles.short} accessibilityRole="alert">
              <AppText variant="caption" tone="danger">
                Not enough balance.
              </AppText>
              <Pressable accessibilityRole="link" onPress={() => navigation.navigate('AddMoney')}>
                <AppText variant="captionStrong" tone="accentStrong">
                  Add money
                </AppText>
              </Pressable>
            </View>
          ) : (
            <AppText variant="caption" tone="fgMuted">
              {balance === undefined ? 'Checking your balance…' : `Wallet balance ${formatPaise(balance)}`}
            </AppText>
          )}
        </View>
        <TextInput
          accessibilityLabel="Note"
          value={note}
          onChangeText={setNote}
          maxLength={120}
          placeholder="Add a note (optional)"
          placeholderTextColor={colors.fgMuted}
          style={[styles.note, { backgroundColor: colors.surface2, color: colors.fg }]}
        />
      </View>
      <View style={styles.footer}>
        <Button
          testID="pay"
          label={amountPaise ? `Pay ${formatRupeesShort(amountPaise)}` : 'Pay'}
          onPress={openSheet}
          disabled={!ready}
        />
      </View>
      <PinSheet
        visible={sheetOpen}
        subtitle={`Paying ${amountPaise ? formatPaise(amountPaise) : ''} to ${merchant.name}`}
        busy={payment.isPending}
        error={pinError}
        locked={locked}
        failures={failures}
        onClose={() => setSheetOpen(false)}
        onSubmit={submit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { padding: space.xxl, gap: space.md },
  form: { flex: 1 },
  body: { flex: 1, paddingHorizontal: space.xxl, paddingTop: space.xl, gap: space.xxl },
  amount: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
  short: { flexDirection: 'row', gap: space.xs },
  note: { borderRadius: radius.md, paddingHorizontal: space.md + 2, minHeight: 48, fontFamily: fontFamily.regular, fontSize: 15 },
  footer: { paddingHorizontal: space.xxl, paddingBottom: space.lg },
});

export function PayScreen(props: MainScreenProps<'Pay'>) {
  return (
    <FeatureGate feature="SCAN_PAY" title="Scan & pay" icon="scan" message="Paying shops is switched off for a little while. Your balance is safe." onBack={props.navigation.goBack}>
      <PayContent {...props} />
    </FeatureGate>
  );
}
