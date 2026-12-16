import React from 'react';
import { Avatar, ListItem, PillButton } from '../../../components/ui';
import { dayLabel, formatRupeesShort } from '../../../lib/format';
import { Payee } from '../api';

type Props = { payee: Payee; onPay: () => void; divider?: boolean };

export function PayeeRow({ payee, onPay, divider }: Props) {
  return (
    <ListItem
      testID={`pay-again-${payee.handle}`}
      title={payee.name}
      subtitle={`Last paid ${formatRupeesShort(payee.lastAmountPaise)} · ${dayLabel(payee.lastPaidAt)}`}
      leading={<Avatar name={payee.name} tone="accent" />}
      trailing={<PillButton label="Pay" accessibilityLabel={`Pay ${payee.name} again`} onPress={onPay} />}
      divider={divider}
    />
  );
}
