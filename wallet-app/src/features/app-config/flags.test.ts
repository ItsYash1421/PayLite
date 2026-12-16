import { autoAdvanceMs, bannersIn, flagsOf, slotOf, targetAvailable } from './flags';
import { AppConfig, HomeBanner } from './types';

describe('flagsOf', () => {
  it('treats every feature as on until the config arrives', () => {
    expect(flagsOf(undefined).SPENDS).toBe(true);
  });

  it('uses the switches the server sends', () => {
    const flags = flagsOf({ flags: { ...flagsOf(undefined), REWARDS: false }, banners: [] });
    expect(flags.REWARDS).toBe(false);
    expect(flags.SCAN_PAY).toBe(true);
  });
});

describe('targetAvailable', () => {
  const flags = { ...flagsOf(undefined), ADD_MONEY: false };

  it('hides a button whose feature is off', () => {
    expect(targetAvailable('ADD_MONEY', flags)).toBe(false);
  });

  it('keeps buttons that need no feature', () => {
    expect(targetAvailable('HISTORY', flags)).toBe(true);
  });

  it('has nothing to show without a target', () => {
    expect(targetAvailable(undefined, flags)).toBe(false);
  });
});

describe('home slots', () => {
  const banner = (id: string, placement: HomeBanner['placement']): HomeBanner => ({
    id,
    title: id,
    body: id,
    art: 'COINS',
    tone: 'NAVY',
    placement,
  });
  const config: AppConfig = {
    flags: flagsOf(undefined),
    banners: [banner('cover', 'HERO'), banner('a', 'STRIP'), banner('b', 'STRIP')],
    slots: { STRIP: { layout: 'SINGLE', autoAdvanceSeconds: 5 }, HERO: { layout: 'CAROUSEL', autoAdvanceSeconds: 0 } },
  };

  it('splits banners by placement and keeps one for a single slot', () => {
    expect(bannersIn(config, 'HERO').map(item => item.id)).toEqual(['cover']);
    expect(bannersIn(config, 'STRIP').map(item => item.id)).toEqual(['a']);
  });

  it('falls back to a five second carousel when the server sends no slot', () => {
    expect(slotOf(undefined, 'STRIP')).toEqual({ layout: 'CAROUSEL', autoAdvanceSeconds: 5 });
    expect(bannersIn({ flags: flagsOf(undefined), banners: [banner('a', 'STRIP'), banner('b', 'STRIP')] }, 'STRIP')).toHaveLength(2);
  });

  it('only moves on its own for a carousel with a timer', () => {
    expect(autoAdvanceMs(slotOf(config, 'STRIP'))).toBe(0);
    expect(autoAdvanceMs(slotOf(config, 'HERO'))).toBe(0);
    expect(autoAdvanceMs({ layout: 'CAROUSEL', autoAdvanceSeconds: 6 })).toBe(6000);
  });
});
