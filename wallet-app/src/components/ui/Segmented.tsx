import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Pressable } from './Pressable';

type Props<T extends string> = {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.track, { backgroundColor: colors.surface2 }]}>
      {options.map(option => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.option, selected && { backgroundColor: colors.surface }]}>
            <AppText variant={selected ? 'label' : 'captionStrong'} tone={selected ? 'fg' : 'fgMuted'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', alignSelf: 'flex-start', padding: 2, borderRadius: radius.sm + 2, gap: 2 },
  option: { paddingHorizontal: space.md + 2, paddingVertical: space.xs + 2, borderRadius: radius.sm },
});
