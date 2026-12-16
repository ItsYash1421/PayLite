import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Reveal, Screen } from '../../../components/ui';
import { greeting } from '../../../lib/format';
import { space } from '../../../theme';
import { useSignedInUser } from '../../auth/SessionProvider';
import { BalanceCard } from '../components/BalanceCard';
import { QuickAction, QuickActions } from '../components/QuickActions';
import { RecentActivity } from '../components/RecentActivity';
import { useRefreshMoney } from '../hooks';

export function HomeScreen() {
  const navigation = useNavigation();
  const user = useSignedInUser();
  const refreshMoney = useRefreshMoney();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await refreshMoney().finally(() => setRefreshing(false));
  };
  const actions: QuickAction[] = [
    { key: 'scan-and-pay', label: 'Scan & pay', icon: 'scan', primary: true, onPress: () => navigation.navigate('Scan') },
    { key: 'add-money', label: 'Add money', icon: 'plus', onPress: () => navigation.navigate('AddMoney') },
    { key: 'passbook', label: 'Passbook', icon: 'history', onPress: () => navigation.navigate('Tabs', { screen: 'History' }) },
    { key: 'wallet-pin', label: 'Wallet PIN', icon: 'lock', onPress: () => navigation.navigate('ChangePin') },
  ];
  return (
    <Screen scroll edges={['top']} refreshing={refreshing} onRefresh={refresh}>
      <Reveal index={0} style={styles.greeting}>
        <Avatar name={user.fullName} tone="brand" />
        <View style={styles.hello}>
          <AppText variant="caption" tone="fgMuted">
            {greeting()}
          </AppText>
          <AppText variant="headline" numberOfLines={1}>
            {user.fullName}
          </AppText>
        </View>
      </Reveal>
      <Reveal index={1}>
        <BalanceCard />
      </Reveal>
      <Reveal index={2}>
        <QuickActions actions={actions} />
      </Reveal>
      <Reveal index={3}>
        <RecentActivity
          onOpen={paymentId => navigation.navigate('PaymentDetail', { paymentId })}
          onSeeAll={() => navigation.navigate('Tabs', { screen: 'History' })}
          onAddMoney={() => navigation.navigate('AddMoney')}
        />
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs },
  hello: { flex: 1 },
});
