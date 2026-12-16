import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';

export function FormError({ message }: { message: string | null }) {
  const { colors } = useTheme();
  if (!message) {
    return null;
  }
  return (
    <View accessibilityRole="alert" style={[styles.box, { backgroundColor: colors.dangerSoft }]}>
      <Icon name="alert" tone="danger" size={18} />
      <AppText variant="caption" tone="danger" style={styles.text}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md },
  text: { flex: 1 },
});
