import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Icon, IconName } from '../../components/ui';
import { HistoryScreen } from '../../features/history/screens/HistoryScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import { HomeScreen } from '../../features/wallet/screens/HomeScreen';
import { fontFamily, size, useTheme } from '../../theme';
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, IconName> = {
  Home: 'home',
  ScanTab: 'scan',
  History: 'history',
  Profile: 'user',
};

function ScanPlaceholder() {
  return null;
}

function tabIcon(name: keyof TabParamList) {
  return ({ focused }: { focused: boolean }) => (
    <Icon name={ICONS[name]} tone={focused ? 'accentStrong' : 'fgMuted'} size={size.icon} />
  );
}

export function MainTabs() {
  const { colors } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accentStrong,
        tabBarInactiveTintColor: colors.fgMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: fontFamily.medium, fontSize: 11 },
        tabBarIcon: tabIcon(route.name),
      })}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen
        name="ScanTab"
        component={ScanPlaceholder}
        options={{ title: 'Scan', tabBarButtonTestID: 'tab-scan' }}
        listeners={({ navigation }) => ({
          tabPress: event => {
            event.preventDefault();
            navigation.getParent()?.navigate('Scan');
          },
        })}
      />
      <Tab.Screen name="History" component={HistoryScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
