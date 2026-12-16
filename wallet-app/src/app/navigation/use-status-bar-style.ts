import { NavigationProp, ParamListBase, useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import { useCallback } from 'react';

export type StatusBarStyle = NonNullable<NativeStackNavigationOptions['statusBarStyle']>;

function nearestStack(navigation: NavigationProp<ParamListBase>): NavigationProp<ParamListBase> | undefined {
  let current: NavigationProp<ParamListBase> | undefined = navigation;
  while (current && current.getState()?.type !== 'stack') {
    current = current.getParent();
  }
  return current;
}

export function useStatusBarStyle(style: StatusBarStyle) {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  useFocusEffect(
    useCallback(() => {
      const stack = nearestStack(navigation);
      stack?.setOptions({ statusBarStyle: style });
      return () => stack?.setOptions({ statusBarStyle: 'auto' });
    }, [navigation, style]),
  );
}
