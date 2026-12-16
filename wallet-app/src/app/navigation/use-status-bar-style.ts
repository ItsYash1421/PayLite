import { NavigationProp, ParamListBase, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useCallback } from 'react';
import { useTheme } from '../../theme';

export type StatusBarStyle = 'light' | 'dark';

export const ON_DARK_SURFACE: NativeStackNavigationOptions = { statusBarStyle: 'light' };

export function useThemeStatusBarStyle(): StatusBarStyle {
  const { dark } = useTheme();
  return dark ? 'light' : 'dark';
}

function nearestStack(navigation: NavigationProp<ParamListBase>): NavigationProp<ParamListBase> | undefined {
  let current: NavigationProp<ParamListBase> | undefined = navigation;
  while (current && current.getState()?.type !== 'stack') {
    current = current.getParent();
  }
  return current;
}

export function useStatusBarStyle(style: StatusBarStyle | null) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const themeStyle = useThemeStatusBarStyle();
  useFocusEffect(
    useCallback(() => {
      const stack = nearestStack(navigation);
      stack?.setOptions({ statusBarStyle: style ?? themeStyle });
      return () => stack?.setOptions({ statusBarStyle: themeStyle });
    }, [navigation, style, themeStyle]),
  );
}
