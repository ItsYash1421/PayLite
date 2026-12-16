import React from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { useTheme } from '../../../theme';
import { BannerArt as ArtKey } from '../../app-config/types';
import { ToneStyle } from '../tones';

export type ArtName = ArtKey | 'CAMERA';

type Props = { art: ArtName; tone: ToneStyle; size?: number };

type Inks = { ink: string; spark: string; plate: string; coin: string; coinInk: string; paper: string };

function Sparkle({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <Path
      d={`M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z`}
      fill={fill}
    />
  );
}

function Coin({ x, y, r, inks }: { x: number; y: number; r: number; inks: Inks }) {
  return (
    <G>
      <Circle cx={x} cy={y + r * 0.14} r={r} fill={inks.coinInk} />
      <Circle cx={x} cy={y} r={r} fill={inks.coin} />
      <Circle cx={x} cy={y} r={r * 0.68} fill="none" stroke={inks.coinInk} strokeOpacity={0.35} strokeWidth={r * 0.1} />
      <Path
        d={`M${x - r * 0.3} ${y - r * 0.34}H${x + r * 0.3}M${x - r * 0.3} ${y - r * 0.08}H${x + r * 0.3}M${x - r * 0.3} ${y - r * 0.34}C${x + r * 0.34} ${y - r * 0.34} ${x + r * 0.34} ${y + r * 0.18} ${x - r * 0.26} ${y + r * 0.18}L${x + r * 0.22} ${y + r * 0.42}`}
        stroke={inks.coinInk}
        strokeWidth={r * 0.13}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </G>
  );
}

function Art({ art, inks }: { art: ArtName; inks: Inks }) {
  const line = { stroke: inks.ink, strokeWidth: 3.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  switch (art) {
    case 'COINS':
      return (
        <G>
          <Coin x={45} y={29} r={13} inks={inks} />
          <Coin x={29} y={42} r={16} inks={inks} />
          <Sparkle x={55} y={50} r={5} fill={inks.spark} />
          <Sparkle x={18} y={20} r={3.5} fill={inks.spark} />
        </G>
      );
    case 'SCAN':
      return (
        <G>
          <Path d="M20 28v-5a3 3 0 0 1 3-3h5M44 20h5a3 3 0 0 1 3 3v5M52 44v5a3 3 0 0 1-3 3h-5M28 52h-5a3 3 0 0 1-3-3v-5" {...line} />
          <Rect x={27} y={27} width={7} height={7} rx={1.5} fill={inks.ink} />
          <Rect x={38} y={27} width={7} height={7} rx={1.5} fill={inks.ink} />
          <Rect x={27} y={38} width={7} height={7} rx={1.5} fill={inks.ink} />
          <Rect x={39} y={39} width={5} height={5} rx={1} fill={inks.ink} opacity={0.6} />
          <Path d="M16 36h40" stroke={inks.spark} strokeWidth={3.2} strokeLinecap="round" />
        </G>
      );
    case 'WALLET':
      return (
        <G>
          <Rect x={24} y={16} width={26} height={18} rx={3} fill={inks.spark} transform="rotate(-10 37 25)" />
          <Rect x={15} y={24} width={42} height={30} rx={6} fill={inks.paper} stroke={inks.ink} strokeWidth={3.2} />
          <Path d="M57 34h-11a5 5 0 0 0 0 10h11" {...line} />
          <Circle cx={47} cy={39} r={2.2} fill={inks.ink} />
        </G>
      );
    case 'SHIELD':
      return (
        <G>
          <Path d="M36 14l18 6v13c0 12-8 20-18 25-10-5-18-13-18-25V20z" fill={inks.paper} stroke={inks.ink} strokeWidth={3.2} strokeLinejoin="round" />
          <Path d="M28 36l6 6 11-12" stroke={inks.spark} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      );
    case 'GIFT':
      return (
        <G>
          <Rect x={17} y={31} width={38} height={23} rx={3} fill={inks.paper} stroke={inks.ink} strokeWidth={3.2} />
          <Rect x={14} y={24} width={44} height={9} rx={2.5} fill={inks.ink} />
          <Path d="M36 24v30" stroke={inks.spark} strokeWidth={5} />
          <Path d="M36 24c-4-8-14-9-14-3 0 4 8 4 14 3zM36 24c4-8 14-9 14-3 0 4-8 4-14 3z" fill="none" stroke={inks.ink} strokeWidth={3} strokeLinejoin="round" />
        </G>
      );
    case 'CHART':
      return (
        <G>
          <Rect x={18} y={40} width={9} height={14} rx={2.5} fill={inks.ink} opacity={0.45} />
          <Rect x={31.5} y={31} width={9} height={23} rx={2.5} fill={inks.ink} opacity={0.7} />
          <Rect x={45} y={22} width={9} height={32} rx={2.5} fill={inks.ink} />
          <Path d="M17 30l12-9 9 5 14-10" stroke={inks.spark} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      );
    case 'RECEIPT':
      return (
        <G>
          <Path d="M22 14h28v42l-4.7-3-4.6 3-4.7-3-4.7 3-4.6-3-4.7 3z" fill={inks.paper} stroke={inks.ink} strokeWidth={3.2} strokeLinejoin="round" />
          <Path d="M29 25h14M29 33h14M29 41h8" {...line} />
          <Circle cx={50} cy={48} r={8} fill={inks.spark} />
          <Path d="M46.5 48l2.5 2.5 4.5-5" stroke={inks.paper} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      );
    case 'CAMERA':
      return (
        <G>
          <Path d="M17 28a4 4 0 0 1 4-4h6l4-6h10l4 6h6a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z" fill={inks.paper} stroke={inks.ink} strokeWidth={3.2} strokeLinejoin="round" />
          <Circle cx={36} cy={37} r={8.5} fill="none" stroke={inks.ink} strokeWidth={3.2} />
          <Circle cx={36} cy={37} r={3.2} fill={inks.spark} />
          <Sparkle x={56} y={17} r={4.5} fill={inks.spark} />
        </G>
      );
  }
}

export function BannerArt({ art, tone, size = 72 }: Props) {
  const { colors } = useTheme();
  const inks: Inks = {
    ink: colors[tone.ink],
    spark: colors[tone.spark],
    plate: colors[tone.plate],
    coin: colors.coin,
    coinInk: colors.coinInk,
    paper: tone.plate === 'onMarkSoft' ? colors.mark : colors.surface,
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" accessibilityElementsHidden importantForAccessibility="no">
      <Rect width={72} height={72} rx={20} fill={inks.plate} />
      <Art art={art} inks={inks} />
    </Svg>
  );
}
