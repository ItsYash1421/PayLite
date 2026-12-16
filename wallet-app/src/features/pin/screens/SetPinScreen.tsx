import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Header, Screen, usePinEntry, useToast } from '../../../components/ui';
import { errorMessage, isApiError } from '../../../lib/api-client';
import { space } from '../../../theme';
import { PinEntry } from '../components/PinEntry';
import { advancePinFlow, PinStep, startPinFlow } from '../flow';
import { useSetPin } from '../hooks';

const COPY: Record<PinStep, { title: string; subtitle: string }> = {
  current: { title: 'Enter your current PIN', subtitle: 'We need it before you choose a new one.' },
  new: { title: 'Set your payment PIN', subtitle: "You'll enter these 4 digits for every payment. Avoid 1234 or 1111." },
  confirm: { title: 'Confirm your PIN', subtitle: 'Enter the same 4 digits again.' },
};

const WEAK_PIN_MESSAGE = "Pick a PIN that isn't repeated or sequential digits";

type Props = { changing?: boolean; onDone?: () => void; onBack?: () => void };

export function SetPinScreen({ changing = false, onDone, onBack }: Props) {
  const toast = useToast();
  const save = useSetPin();
  const [flow, setFlow] = useState(() => startPinFlow(changing));
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const entry = usePinEntry(entered => {
    entry.clear();
    const result = advancePinFlow(flow, entered);
    setFlow(result.state);
    if (result.kind === 'next') {
      setError(null);
      return;
    }
    if (result.kind === 'weak') {
      setError(WEAK_PIN_MESSAGE);
      setShake(value => value + 1);
      return;
    }
    if (result.kind === 'mismatch') {
      setError("PINs didn't match. Try again");
      setShake(value => value + 1);
      return;
    }
    save.mutate(
      { pin: result.pin, currentPin: result.currentPin },
      {
        onSuccess: () => {
          if (changing) {
            toast('Payment PIN changed', 'success');
          }
          onDone?.();
        },
        onError: caught => {
          const wrongCurrent =
            changing && isApiError(caught) && (caught.code === 'INCORRECT_PIN' || caught.code === 'PIN_LOCKED');
          setFlow(wrongCurrent ? startPinFlow(true) : { step: 'new', current: result.state.current, chosen: '' });
          setError(errorMessage(caught));
          setShake(value => value + 1);
        },
      },
    );
  });
  const copy = COPY[flow.step];
  return (
    <Screen background="surface" padded={false}>
      <Header onBack={onBack} />
      <View style={styles.body}>
        <PinEntry
          spread
          title={copy.title}
          subtitle={copy.subtitle}
          filled={save.isPending ? 4 : entry.pin.length}
          error={error}
          shakeKey={shake}
          busy={save.isPending}
          onDigit={entry.append}
          onDelete={entry.remove}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, paddingHorizontal: space.xxl, paddingTop: space.xxl, paddingBottom: space.lg },
});
