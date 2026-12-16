import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Palette, size as sizes, useTheme } from '../../theme';

const PATHS = {
  home: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  scan: ['M3 7V5a2 2 0 0 1 2-2h2', 'M17 3h2a2 2 0 0 1 2 2v2', 'M21 17v2a2 2 0 0 1-2 2h-2', 'M7 21H5a2 2 0 0 1-2-2v-2', 'M7 12h10'],
  history: ['M3 12a9 9 0 1 0 3-6.7L3 8', 'M3 3v5h5', 'M12 7v5l3 2'],
  back: ['m15 18-6-6 6-6'],
  chevron: ['m9 18 6-6-6-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  check: ['M20 6 9 17l-5-5'],
  close: ['M18 6 6 18', 'm6 6 12 12'],
  bell: ['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9', 'M10.3 21a1.94 1.94 0 0 0 3.4 0'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10', 'm9 12 2 2 4-4'],
  delete: ['M21 5H9l-7 7 7 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z', 'm18 9-6 6', 'm12 9 6 6'],
  flash: ['M13 2 3 14h9l-1 8 10-12h-9z'],
  moon: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'm16 17 5-5-5-5', 'M21 12H9'],
  wallet: ['M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3', 'M21 12h-5a2 2 0 0 0 0 4h5z'],
  arrowDown: ['M12 5v14', 'm19 12-7 7-7-7'],
  arrowUp: ['M12 19V5', 'm5 12 7-7 7 7'],
  refresh: ['M21 12a9 9 0 1 1-3-6.7L21 8', 'M21 3v5h-5'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'],
  eyeOff: [
    'm3 3 18 18',
    'M10.6 5.1A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2',
    'M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6',
    'M9.9 9.9a3 3 0 0 0 4.2 4.2',
  ],
  share: ['M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7', 'm16 6-4-4-4 4', 'M12 2v13'],
  gift: ['M20 12v9H4v-9', 'M2 7h20v5H2z', 'M12 21V7', 'M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7', 'M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7'],
  chart: ['M3 3v18h18', 'M8 17v-4', 'M13 17V9', 'M18 17V5'],
  calendar: ['M7 3v3', 'M17 3v3', 'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 10h16'],
  download: ['M12 3v12', 'm7 10 5 5 5-5', 'M5 21h14'],
  file: ['M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'],
  table: ['M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M3 9h18', 'M3 15h18', 'M9 3v18'],
} as const;

export type IconName = keyof typeof PATHS | 'user' | 'alert' | 'lock';

type Props = {
  name: IconName;
  tone?: keyof Palette;
  size?: number;
  strokeWidth?: number;
};

export function Icon({ name, tone = 'fg', size = sizes.icon, strokeWidth = 1.8 }: Props) {
  const { colors } = useTheme();
  const stroke = colors[tone];
  const common = { stroke, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'user' && (
        <>
          <Circle cx={12} cy={8} r={4} {...common} />
          <Path d="M4 21a8 8 0 0 1 16 0" {...common} />
        </>
      )}
      {name === 'alert' && (
        <>
          <Circle cx={12} cy={12} r={10} {...common} />
          <Path d="M12 8v4" {...common} />
          <Path d="M12 16h.01" {...common} />
        </>
      )}
      {name === 'lock' && (
        <>
          <Rect x={4} y={11} width={16} height={10} rx={2} {...common} />
          <Path d="M8 11V7a4 4 0 0 1 8 0v4" {...common} />
        </>
      )}
      {name in PATHS && PATHS[name as keyof typeof PATHS].map(d => <Path key={d} d={d} {...common} />)}
    </Svg>
  );
}
