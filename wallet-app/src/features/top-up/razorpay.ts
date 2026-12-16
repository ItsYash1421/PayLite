import RazorpayCheckout, { RazorpayFailure } from 'react-native-razorpay';
import { UserFacingError } from '../../lib/api-client';
import { User } from '../auth/types';
import { Checkout, GatewayProof } from './api';

const CANCELLED = /cancel/i;

export class CheckoutCancelled extends UserFacingError {
  constructor() {
    super('You closed the payment window. No money was taken.');
  }
}

function failureText(failure: RazorpayFailure): string {
  return failure.error?.description ?? failure.description ?? 'The payment did not go through.';
}

export async function openCheckout(checkout: Checkout, user: User, accent: string): Promise<GatewayProof> {
  if (checkout.provider !== 'razorpay') {
    throw new UserFacingError("Adding money isn't available on this server right now.");
  }
  try {
    const result = await RazorpayCheckout.open({
      key: checkout.keyId,
      order_id: checkout.orderId,
      amount: checkout.amountPaise,
      currency: checkout.currency,
      name: 'GenzPay',
      description: 'Add money to wallet',
      prefill: { email: user.email, name: user.fullName },
      theme: { color: accent },
    });
    return {
      razorpayOrderId: result.razorpay_order_id,
      razorpayPaymentId: result.razorpay_payment_id,
      razorpaySignature: result.razorpay_signature,
    };
  } catch (caught) {
    const failure = (caught ?? {}) as RazorpayFailure;
    const text = failureText(failure);
    if (CANCELLED.test(text) || failure.error?.reason === 'payment_cancelled') {
      throw new CheckoutCancelled();
    }
    throw new UserFacingError(text);
  }
}
