export type PinStep = 'current' | 'new' | 'confirm';

export type PinFlowState = { step: PinStep; current: string; chosen: string };

export type PinFlowResult =
  | { kind: 'next'; state: PinFlowState }
  | { kind: 'mismatch'; state: PinFlowState }
  | { kind: 'weak'; state: PinFlowState }
  | { kind: 'submit'; state: PinFlowState; pin: string; currentPin?: string };

function moves(pin: string, step: number) {
  return [...pin].every((digit, index) => index === 0 || Number(digit) - Number(pin[index - 1]) === step);
}

export function isWeakPin(pin: string) {
  return new Set(pin).size === 1 || moves(pin, 1) || moves(pin, -1);
}

export function startPinFlow(changing: boolean): PinFlowState {
  return { step: changing ? 'current' : 'new', current: '', chosen: '' };
}

export function advancePinFlow(state: PinFlowState, entered: string): PinFlowResult {
  if (state.step === 'current') {
    return { kind: 'next', state: { ...state, step: 'new', current: entered } };
  }
  if (state.step === 'new') {
    if (isWeakPin(entered)) {
      return { kind: 'weak', state };
    }
    return { kind: 'next', state: { ...state, step: 'confirm', chosen: entered } };
  }
  if (entered !== state.chosen) {
    return { kind: 'mismatch', state: { ...state, step: 'new', chosen: '' } };
  }
  return { kind: 'submit', state, pin: entered, currentPin: state.current || undefined };
}
