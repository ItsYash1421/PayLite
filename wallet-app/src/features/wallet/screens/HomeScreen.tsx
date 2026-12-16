import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Screen } from '../../../components/ui';
import { greeting } from '../../../lib/format';
import { space } from '../../../theme';
import { useSignedInUser } from '../../auth/SessionProvider';
import { BalanceCard } from '../components/BalanceCard';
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
  return (
    <Screen scroll edges={['top']} refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.greeting}>
        <Avatar name={user.fullName} tone="brand" />
        <View style={styles.hello}>
          <AppText variant="caption" tone="fgMuted">
            {greeting()}
          </AppText>
          <AppText variant="headline" numberOfLines={1}>
            {user.fullName}
          </AppText>
        </View>
      </View>
      <BalanceCard onScan={() => navigation.navigate('Scan')} onAddMoney={() => navigation.navigate('AddMoney')} />
      <RecentActivity
        onOpen={paymentId => navigation.navigate('PaymentDetail', { paymentId })}
        onSeeAll={() => navigation.navigate('Tabs', { screen: 'History' })}
        onAddMoney={() => navigation.navigate('AddMoney')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs },
  hello: { flex: 1 },
});
