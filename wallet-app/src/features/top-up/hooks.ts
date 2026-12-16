import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { isApiError } from '../../lib/api-client';
import { newIdempotencyKey } from '../../lib/ids';
import { useTheme } from '../../theme';
import { useSignedInUser } from '../auth/SessionProvider';
import { useRefreshMoney } from '../wallet/hooks';
import { confirmTopUp, createTopUp } from './api';
import { openCheckout } from './razorpay';

export function useAddMoney() {
  const user = useSignedInUser();
  const { colors } = useTheme();
  const refreshMoney = useRefreshMoney();
  const createKey = useRef<{ amountPaise: number; key: string } | null>(null);
  return useMutation({
    mutationFn: async (amountPaise: number) => {
      if (createKey.current?.amountPaise !== amountPaise) {
        createKey.current = { amountPaise, key: newIdempotencyKey() };
      }
      const topUp = await createTopUp(amountPaise, createKey.current.key);
      createKey.current = null;
      const proof = await openCheckout(topUp.checkout, user, colors.accent);
      return confirmTopUp(topUp.payment.id, proof);
    },
    onError: error => {
      if (isApiError(error)) {
        createKey.current = null;
      }
    },
    onSettled: () => refreshMoney(),
  });
}
