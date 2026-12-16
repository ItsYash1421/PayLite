import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { IconName } from '../../components/ui';
import { useFlags } from '../../features/app-config/hooks';
import { HistoryScreen } from '../../features/history/screens/HistoryScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import { SpendsScreen } from '../../features/spends/screens/SpendsScreen';
import { HomeScreen } from '../../features/wallet/screens/HomeScreen';
import { TabBar } from './TabBar';
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, IconName> = {
  Home: 'home',
  History: 'history',
  ScanTab: 'scan',
  Spends: 'chart',
  Profile: 'user',
};

function ScanPlaceholder() {
  return null;
}

function renderTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} icons={ICONS} raisedRoute="ScanTab" />;
}

export function MainTabs() {
  const flags = useFlags();
  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarButtonTestID: 'tab-home' }} />
      <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarButtonTestID: 'tab-history' }} />
      {flags.SCAN_PAY ? (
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
      ) : null}
      {flags.SPENDS ? (
        <Tab.Screen name="Spends" component={SpendsScreen} options={{ tabBarButtonTestID: 'tab-spends' }} />
      ) : null}
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarButtonTestID: 'tab-profile' }} />
    </Tab.Navigator>
  );
}
