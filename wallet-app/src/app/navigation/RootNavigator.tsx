import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { EmptyState, Screen, Skeleton } from '../../components/ui';
import { SignInScreen } from '../../features/auth/screens/SignInScreen';
import { SignUpScreen } from '../../features/auth/screens/SignUpScreen';
import { useRefreshConfigOnForeground } from '../../features/app-config/hooks';
import { useSession } from '../../features/auth/SessionProvider';
import { PaymentDetailScreen } from '../../features/history/screens/PaymentDetailScreen';
import { PayScreen } from '../../features/pay/screens/PayScreen';
import { PaymentResultScreen } from '../../features/pay/screens/PaymentResultScreen';
import { ScanScreen } from '../../features/pay/screens/ScanScreen';
import { usePinStatus } from '../../features/pin/hooks';
import { RewardsScreen } from '../../features/rewards/screens/RewardsScreen';
import { SetPinScreen } from '../../features/pin/screens/SetPinScreen';
import { AddMoneyScreen } from '../../features/top-up/screens/AddMoneyScreen';
import { errorMessage } from '../../lib/api-client';
import { MainTabs } from './MainTabs';
import { ON_DARK_SURFACE, useThemeStatusBarStyle } from './use-status-bar-style';
import { AuthStackParamList, MainScreenProps, MainStackParamList } from './types';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();

function Splash() {
  return (
    <Screen>
      <Skeleton width={140} height={24} />
    </Screen>
  );
}

function ChangePinScreen({ navigation }: MainScreenProps<'ChangePin'>) {
  return <SetPinScreen changing onDone={navigation.goBack} onBack={navigation.goBack} />;
}

function SignedInNavigator() {
  const pin = usePinStatus();
  const { signOut } = useSession();
  const statusBarStyle = useThemeStatusBarStyle();
  useRefreshConfigOnForeground();
  if (pin.isPending) {
    return <Splash />;
  }
  if (pin.isError) {
    return (
      <Screen>
        <EmptyState
          icon="alert"
          tone="danger"
          title="Couldn't reach GenzPay"
          message={errorMessage(pin.error)}
          actionLabel="Try again"
          onAction={() => pin.refetch()}
        />
      </Screen>
    );
  }
  if (!pin.data.set) {
    return <SetPinScreen onBack={signOut} />;
  }
  return (
    <MainStack.Navigator screenOptions={{ headerShown: false, statusBarStyle }}>
      <MainStack.Screen name="Tabs" component={MainTabs} />
      <MainStack.Screen name="Scan" component={ScanScreen} options={{ ...ON_DARK_SURFACE, animation: 'slide_from_bottom' }} />
      <MainStack.Screen name="Pay" component={PayScreen} />
      <MainStack.Screen name="PaymentResult" component={PaymentResultScreen} options={{ gestureEnabled: false, animation: 'fade' }} />
      <MainStack.Screen name="PaymentDetail" component={PaymentDetailScreen} />
      <MainStack.Screen name="AddMoney" component={AddMoneyScreen} />
      <MainStack.Screen name="ChangePin" component={ChangePinScreen} />
      <MainStack.Screen name="Rewards" component={RewardsScreen} />
    </MainStack.Navigator>
  );
}

export function RootNavigator() {
  const { state } = useSession();
  const statusBarStyle = useThemeStatusBarStyle();
  if (state.status === 'restoring') {
    return <Splash />;
  }
  if (state.status === 'signedOut') {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false, statusBarStyle }}>
        <AuthStack.Screen name="SignIn" component={SignInScreen} />
        <AuthStack.Screen name="SignUp" component={SignUpScreen} />
      </AuthStack.Navigator>
    );
  }
  return <SignedInNavigator />;
}
