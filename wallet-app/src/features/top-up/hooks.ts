import { useMutation } from '@tanstack/react-query';
import { useIdempotencyKeeper } from '../../lib/use-idempotent-mutation';
import { useTheme } from '../../theme';
import { useSignedInUser } from '../auth/SessionProvider';
import { useRefreshMoney } from '../wallet/hooks';
import { confirmTopUp, createTopUp } from './api';
import { openCheckout } from './razorpay';

export function useAddMoney() {
  const user = useSignedInUser();
  const { colors } = useTheme();
  const refreshMoney = useRefreshMoney();
  const createKey = useIdempotencyKeeper();
  return useMutation({
    mutationFn: async (amountPaise: number) => {
      const topUp = await createTopUp(amountPaise, createKey.keyFor(amountPaise));
      createKey.release();
      const proof = await openCheckout(topUp.checkout, user, colors.accent);
      return confirmTopUp(topUp.payment.id, proof);
    },
    onError: createKey.releaseAfter,
    onSettled: () => refreshMoney(),
  });
}
