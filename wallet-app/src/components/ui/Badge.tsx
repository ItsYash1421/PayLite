import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette, radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral';

const LOOK: Record<BadgeTone, { fill: keyof Palette; ink: keyof Palette }> = {
  success: { fill: 'successSoft', ink: 'success' },
  warning: { fill: 'warningSoft', ink: 'warning' },
  danger: { fill: 'dangerSoft', ink: 'danger' },
  neutral: { fill: 'surface2', ink: 'fgMuted' },
};

export function Badge({ label, tone }: { label: string; tone: BadgeTone }) {
  const { colors } = useTheme();
  const look = LOOK[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors[look.fill] }]}>
      <View style={[styles.dot, { backgroundColor: colors[look.ink] }]} />
      <AppText variant="captionStrong" tone={look.ink}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs + 2,
    alignSelf: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.md - 2,
    paddingVertical: space.xs,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
