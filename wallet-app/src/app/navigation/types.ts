import { NavigatorScreenParams } from '@react-navigation/native';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { PaymentResponse } from '../../features/history/types';

export type AuthStackParamList = {
  SignIn: undefined;
  SignUp: undefined;
};

export type TabParamList = {
  Home: undefined;
  History: undefined;
  ScanTab: undefined;
  Spends: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList>;
  Scan: undefined;
  Pay: { pa: string; pn?: string };
  PaymentResult: { payment: PaymentResponse };
  PaymentDetail: { paymentId: string };
  AddMoney: undefined;
  ChangePin: undefined;
  Rewards: { revealCardId?: string };
};

export type MainScreenProps<T extends keyof MainStackParamList> = NativeStackScreenProps<MainStackParamList, T>;
export type AuthScreenProps<T extends keyof AuthStackParamList> = NativeStackScreenProps<AuthStackParamList, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends MainStackParamList {}
  }
}

export type MainNavigation = NativeStackNavigationProp<MainStackParamList>;
