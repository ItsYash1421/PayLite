import { Palette } from '../../theme';
import { BannerTone } from '../app-config/types';

export type ToneStyle = {
  card: keyof Palette;
  title: keyof Palette;
  body: keyof Palette;
  cta: keyof Palette;
  plate: keyof Palette;
  ink: keyof Palette;
  spark: keyof Palette;
};

export const BANNER_TONES: Record<BannerTone, ToneStyle> = {
  NAVY: { card: 'mark', title: 'onMark', body: 'onMarkMuted', cta: 'onMark', plate: 'onMarkSoft', ink: 'onMark', spark: 'accent' },
  CYAN: { card: 'accentSoft', title: 'fg', body: 'fgMuted', cta: 'accentStrong', plate: 'surface', ink: 'accentStrong', spark: 'mark' },
  GREEN: { card: 'successSoft', title: 'fg', body: 'fgMuted', cta: 'success', plate: 'surface', ink: 'success', spark: 'mark' },
  AMBER: { card: 'warningSoft', title: 'fg', body: 'fgMuted', cta: 'warning', plate: 'surface', ink: 'warning', spark: 'coin' },
};
