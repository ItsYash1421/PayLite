import { advancePinFlow, isWeakPin, startPinFlow } from './flow';

describe('pin flow', () => {
  it('asks for a new PIN twice when creating', () => {
    const first = advancePinFlow(startPinFlow(false), '2580');
    expect(first).toMatchObject({ kind: 'next', state: { step: 'confirm', chosen: '2580' } });
    expect(advancePinFlow(first.state, '2580')).toMatchObject({ kind: 'submit', pin: '2580', currentPin: undefined });
  });

  it('starts over when the confirmation differs', () => {
    const confirm = advancePinFlow(startPinFlow(false), '2580').state;
    expect(advancePinFlow(confirm, '2581')).toMatchObject({ kind: 'mismatch', state: { step: 'new', chosen: '' } });
  });

  it('asks for the current PIN first when changing', () => {
    const start = startPinFlow(true);
    expect(start.step).toBe('current');
    const afterCurrent = advancePinFlow(start, '2580').state;
    const afterNew = advancePinFlow(afterCurrent, '7391').state;
    expect(advancePinFlow(afterNew, '7391')).toMatchObject({ kind: 'submit', pin: '7391', currentPin: '2580' });
  });

  it('turns down a weak PIN before asking to confirm it', () => {
    const start = startPinFlow(false);
    expect(advancePinFlow(start, '1234')).toMatchObject({ kind: 'weak', state: { step: 'new', chosen: '' } });
  });

  it('spots repeated and sequential PINs like the server does', () => {
    expect(['0000', '1234', '6789', '9876', '3210'].every(isWeakPin)).toBe(true);
    expect(['2468', '2580', '1235', '9870'].some(isWeakPin)).toBe(false);
  });
});
