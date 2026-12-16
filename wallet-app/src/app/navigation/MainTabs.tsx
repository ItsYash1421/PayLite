import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { IconName } from '../../components/ui';
import { HistoryScreen } from '../../features/history/screens/HistoryScreen';
import { ProfileScreen } from '../../features/profile/screens/ProfileScreen';
import { HomeScreen } from '../../features/wallet/screens/HomeScreen';
import { TabBar } from './TabBar';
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

function renderTabBar(props: BottomTabBarProps) {
  return <TabBar {...props} icons={ICONS} />;
}

export function MainTabs() {
  return (
    <Tab.Navigator tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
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
