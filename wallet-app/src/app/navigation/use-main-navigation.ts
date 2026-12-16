import { useNavigation } from '@react-navigation/native';
import { MainNavigation } from './types';

export function useMainNavigation(): MainNavigation {
  return useNavigation<MainNavigation>();
}
