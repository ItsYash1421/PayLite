import React from 'react';
import { StyleSheet, View } from 'react-native';
import { initials } from '../../lib/format';
import { Palette, size as sizes, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon, IconName } from './Icon';

type Props = {
  name?: string;
  icon?: IconName;
  tone?: 'accent' | 'brand' | 'success' | 'muted';
  large?: boolean;
};

const LOOK: Record<NonNullable<Props['tone']>, { fill: keyof Palette; ink: keyof Palette }> = {
  accent: { fill: 'accentSoft', ink: 'accentStrong' },
  brand: { fill: 'mark', ink: 'onAccent' },
  success: { fill: 'successSoft', ink: 'success' },
  muted: { fill: 'surface2', ink: 'fgMuted' },
};

export function Avatar({ name, icon, tone = 'accent', large }: Props) {
  const { colors } = useTheme();
  const look = LOOK[tone];
  const dimension = large ? sizes.avatarLarge : sizes.avatar;
  return (
    <View
      style={[styles.base, { width: dimension, height: dimension, borderRadius: dimension / 2, backgroundColor: colors[look.fill] }]}>
      {icon ? (
        <Icon name={icon} tone={look.ink} size={sizes.iconSmall} />
      ) : (
        <AppText variant={large ? 'headline' : 'label'} tone={look.ink}>
          {initials(name ?? '?')}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
