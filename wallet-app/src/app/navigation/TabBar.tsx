import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, IconName, Pressable } from '../../components/ui';
import { haptics } from '../../lib/haptics';
import { motion, radius, size, space, useTheme } from '../../theme';

const PILL_WIDTH = 56;
const PILL_HEIGHT = 32;
const RAISED = 60;
const RAISED_RING = 5;
const RAISED_LIFT = 22;

export const RAISED_TAB_OVERHANG = RAISED_LIFT + space.sm;

type TabButtonProps = {
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
  testID?: string;
};

function TabButton({ label, icon, focused, onPress, testID }: TabButtonProps) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (focused) {
      scale.value = withSequence(withSpring(1.14, motion.pop), withSpring(1, motion.pop));
    }
  }, [focused, scale]);
  const bump = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      pressedScale={0.9}
      style={styles.tab}>
      <Animated.View style={[styles.iconSlot, bump]}>
        <Icon name={icon} tone={focused ? 'accentStrong' : 'fgMuted'} size={size.icon} />
      </Animated.View>
      <AppText variant="micro" tone={focused ? 'accentStrong' : 'fgMuted'}>
        {label}
      </AppText>
    </Pressable>
  );
}

function RaisedButton({ label, icon, onPress, testID }: Omit<TabButtonProps, 'focused'>) {
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} pressedScale={0.9} style={styles.tab}>
      <View style={[styles.raised, { backgroundColor: colors.accent, borderColor: colors.surface }]}>
        <Icon name={icon} tone="onAccent" size={28} strokeWidth={2.2} />
      </View>
      <AppText variant="micro" tone="fg" style={styles.raisedLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

type Props = BottomTabBarProps & { icons: Record<string, IconName>; raisedRoute?: string };

export function TabBar({ state, descriptors, navigation, icons, raisedRoute }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const slot = width / state.routes.length;
  const offset = useSharedValue(0);
  useEffect(() => {
    offset.value = withSpring(state.index * slot, motion.settle);
  }, [state.index, slot, offset]);
  const sliding = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  return (
    <View
      accessibilityRole="tablist"
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
      style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: insets.bottom }]}>
      {width > 0 ? (
        <Animated.View pointerEvents="none" style={[styles.track, { width: slot }, sliding]}>
          <View style={[styles.pill, { backgroundColor: colors.accentSoft }]} />
        </Animated.View>
      ) : null}
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = options.title ?? route.name;
        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          haptics.select();
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };
        if (route.name === raisedRoute) {
          return (
            <RaisedButton key={route.key} label={label} icon={icons[route.name]} onPress={onPress} testID={options.tabBarButtonTestID} />
          );
        }
        return (
          <TabButton
            key={route.key}
            label={label}
            icon={icons[route.name]}
            focused={focused}
            onPress={onPress}
            testID={options.tabBarButtonTestID}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  track: { position: 'absolute', top: space.sm, left: 0, alignItems: 'center' },
  pill: { width: PILL_WIDTH, height: PILL_HEIGHT, borderRadius: radius.pill },
  tab: { flex: 1, height: size.tabBar + space.sm, alignItems: 'center', paddingTop: space.sm, gap: space.xxs },
  iconSlot: { height: PILL_HEIGHT, justifyContent: 'center' },
  raised: {
    width: RAISED + RAISED_RING * 2,
    height: RAISED + RAISED_RING * 2,
    borderRadius: radius.pill,
    borderWidth: RAISED_RING,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -RAISED_TAB_OVERHANG,
  },
  raisedLabel: { marginTop: -space.xxs },
});
