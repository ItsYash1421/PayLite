import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette, space } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';

type Props = {
  title?: string;
  onBack?: () => void;
  tone?: keyof Palette;
  trailing?: React.ReactNode;
};

export function Header({ title, onBack, tone = 'fg', trailing }: Props) {
  return (
    <View style={styles.row}>
      {onBack ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={12} onPress={onBack}>
          <Icon name="back" tone={tone} />
        </Pressable>
      ) : null}
      {title ? (
        <AppText variant="headline" tone={tone} accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
      ) : (
        <View style={styles.title} />
      )}
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 44 },
  title: { flex: 1 },
});
