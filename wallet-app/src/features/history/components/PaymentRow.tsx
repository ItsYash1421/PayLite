import React from 'react';
import { Avatar, ListItem } from '../../../components/ui';
import { counterparty, isTopUp, rowSubtitle, signedAmount } from '../present';
import { PaymentResponse } from '../types';

type Props = {
  payment: PaymentResponse;
  onPress: () => void;
  divider?: boolean;
  timeOnly?: (iso: string) => string;
};

export function PaymentRow({ payment, onPress, divider, timeOnly }: Props) {
  const amount = signedAmount(payment);
  const title = counterparty(payment);
  return (
    <ListItem
      testID={`payment-${payment.id}`}
      title={title}
      subtitle={rowSubtitle(payment, timeOnly)}
      value={amount.text}
      valueTone={amount.tone}
      divider={divider}
      onPress={onPress}
      leading={isTopUp(payment) ? <Avatar icon="arrowDown" tone="success" /> : <Avatar name={title} />}
    />
  );
}
