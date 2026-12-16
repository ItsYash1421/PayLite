import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../../../theme';

export function CoinGlyph({ size = 18 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={10} cy={10.8} r={8.6} fill={colors.coinInk} />
      <Circle cx={10} cy={10} r={8.6} fill={colors.coin} />
      <Path
        d="M7.4 6.6h5.2M7.4 8.9h5.2M7.4 6.6c5.4 0 5.4 4.6.4 4.6l4 3.4"
        stroke={colors.coinInk}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
