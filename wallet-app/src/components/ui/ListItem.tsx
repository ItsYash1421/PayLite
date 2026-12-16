import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Palette, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';

type Props = {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  value?: string;
  valueTone?: keyof Palette;
  titleTone?: keyof Palette;
  onPress?: () => void;
  chevron?: boolean;
  divider?: boolean;
  testID?: string;
};

export function ListItem({
  title,
  subtitle,
  leading,
  trailing,
  value,
  valueTone = 'fg',
  titleTone = 'fg',
  onPress,
  chevron,
  divider,
  testID,
}: Props) {
  const { colors } = useTheme();
  const body = (
    <View style={[styles.row, divider && [styles.divider, { borderBottomColor: colors.line }]]}>
      {leading}
      <View style={styles.text}>
        <AppText variant="bodyStrong" tone={titleTone} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="fgMuted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {value ? (
        <AppText variant="label" tone={valueTone} style={styles.value}>
          {value}
        </AppText>
      ) : null}
      {trailing}
      {chevron ? <Icon name="chevron" tone="fgMuted" size={18} /> : null}
    </View>
  );
  if (!onPress) {
    return body;
  }
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} pressedScale={0.99}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    minHeight: 64,
  },
  divider: { borderBottomWidth: 1 },
  text: { flex: 1, gap: space.xxs },
  value: { fontSize: 15 },
});
