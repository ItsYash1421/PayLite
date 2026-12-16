import { advancePinFlow, startPinFlow } from './flow';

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
});
