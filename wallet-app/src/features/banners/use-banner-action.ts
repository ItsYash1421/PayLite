import { useCallback } from 'react';
import { useMainNavigation } from '../../app/navigation/use-main-navigation';
import { BannerTarget } from '../app-config/types';

export function useBannerAction() {
  const navigation = useMainNavigation();
  return useCallback(
    (target: BannerTarget) => {
      switch (target) {
        case 'ADD_MONEY':
          return navigation.navigate('AddMoney');
        case 'SCAN':
          return navigation.navigate('Scan');
        case 'REWARDS':
          return navigation.navigate('Rewards', {});
        case 'SPENDS':
          return navigation.navigate('Tabs', { screen: 'Spends' });
        case 'HISTORY':
          return navigation.navigate('Tabs', { screen: 'History' });
        case 'WALLET_PIN':
          return navigation.navigate('ChangePin');
      }
    },
    [navigation],
  );
}
