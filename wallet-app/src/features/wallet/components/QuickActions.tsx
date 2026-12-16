import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Card, Icon, IconName, Pressable } from '../../../components/ui';
import { haptics } from '../../../lib/haptics';
import { Palette, radius, size, space, useTheme } from '../../../theme';

export type QuickAction = { key: string; label: string; icon: IconName; onPress: () => void; primary?: boolean };

const TILE = 52;

export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const { colors } = useTheme();
  return (
    <Card style={styles.card}>
      {actions.map(action => {
        const fill: keyof Palette = action.primary ? 'accent' : 'accentSoft';
        const ink: keyof Palette = action.primary ? 'onAccent' : 'accentStrong';
        return (
          <Pressable
            key={action.key}
            testID={action.key}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            pressedScale={0.92}
            onPress={() => {
              haptics.tap();
              action.onPress();
            }}
            style={styles.action}>
            <View style={[styles.tile, { backgroundColor: colors[fill] }]}>
              <Icon name={action.icon} tone={ink} size={size.icon} />
            </View>
            <AppText variant="micro" align="center" numberOfLines={1}>
              {action.label}
            </AppText>
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: space.lg, paddingHorizontal: space.sm },
  action: { flex: 1, alignItems: 'center', gap: space.sm },
  tile: { width: TILE, height: TILE, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
});
