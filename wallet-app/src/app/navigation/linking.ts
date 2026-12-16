import { LinkingOptions } from '@react-navigation/native';
import { MainStackParamList } from './types';

export const linking: LinkingOptions<MainStackParamList> = {
  prefixes: ['genzpay://'],
  config: {
    screens: {
      Pay: 'pay',
    },
  },
};
