import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { space, useTheme } from '../../theme';
import { AppText } from './AppText';

type Props = { size?: number; withName?: boolean };

export function LogoMark({ size = 40 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no">
      <Rect width={240} height={240} rx={53} fill={colors.mark} />
      <G transform="translate(-3 0)">
        <Path d="M158.4 80.2A55.3 55.3 0 1 0 175 125.8" stroke={colors.onMark} strokeWidth={28} strokeLinecap="round" fill="none" />
        <Path d="M182 118.6H128.4" stroke={colors.accent} strokeWidth={26.3} strokeLinecap="round" fill="none" />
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
