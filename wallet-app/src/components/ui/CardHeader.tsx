import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Pressable } from './Pressable';

type Props = {
  title: string;
  count?: number;
  actionLabel?: string;
  note?: string;
  onAction?: () => void;
  inset?: boolean;
};

export function CardHeader({ title, count, actionLabel, note, onAction, inset = true }: Props) {
  const { colors } = useTheme();
  return (
    <View style={[styles.header, inset && styles.inset]}>
      <View style={styles.title}>
        <AppText variant="label" style={styles.text} accessibilityRole="header">
          {title}
        </AppText>
        {count !== undefined ? (
          <View style={[styles.count, { backgroundColor: colors.surface2 }]}>
            <AppText variant="micro" tone="fgMuted">
              {count}
            </AppText>
          </View>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
          <AppText variant="label" tone="accentStrong">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : note ? (
        <AppText variant="label" tone="accentStrong">
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  inset: { paddingHorizontal: space.lg, paddingTop: space.md + 2 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  text: { fontSize: 15 },
  count: { minWidth: 22, paddingHorizontal: space.sm - 1, paddingVertical: 1, borderRadius: radius.pill, alignItems: 'center' },
});
