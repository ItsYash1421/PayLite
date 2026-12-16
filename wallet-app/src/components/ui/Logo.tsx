import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { space, useTheme } from '../../theme';
import { AppText } from './AppText';

type Props = { size?: number; withName?: boolean };

export function LogoMark({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no">
      <Rect width={240} height={240} rx={53} fill={colors.mark} />
      <G transform="translate(-8 0)">
        <Path
          d="M158 77C148 68 135 64 121 64C90 64 65 89 65 120C65 151 90 176 121 176C151 176 175 152 175 122H121"
          stroke={colors.onMark}
          strokeWidth={19}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <Path d="M159 106L175 122L159 138" stroke={colors.onMark} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Circle cx={195} cy={122} r={6} fill={colors.accent} />
      </G>
    </Svg>
  );
}

export function Logo({ size = 40, withName = true }: Props) {
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="GenzPay">
      <LogoMark size={size} />
      {withName ? (
        <AppText variant="heading" tone="brand">
          GenzPay
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md - 2 },
});
