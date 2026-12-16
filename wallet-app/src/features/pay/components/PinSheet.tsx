import React, { useEffect } from 'react';
import { Sheet, usePinEntry } from '../../../components/ui';
import { PinEntry } from '../../pin/components/PinEntry';

type Props = {
  visible: boolean;
  subtitle: string;
  busy: boolean;
  error: string | null;
  locked: boolean;
  failures: number;
  onClose: () => void;
  onSubmit: (pin: string) => void;
};

export function PinSheet({ visible, subtitle, busy, error, locked, failures, onClose, onSubmit }: Props) {
  const entry = usePinEntry(onSubmit);
  const { clear } = entry;
  useEffect(() => {
    clear();
  }, [failures, visible, clear]);
  return (
    <Sheet visible={visible} onClose={onClose} dismissable={!busy}>
      <PinEntry
        title="Enter your PIN"
        subtitle={subtitle}
        filled={busy ? 4 : entry.pin.length}
        error={error}
        shakeKey={failures}
        busy={busy}
        locked={locked}
        onDigit={entry.append}
        onDelete={entry.remove}
      />
    </Sheet>
  );
}
