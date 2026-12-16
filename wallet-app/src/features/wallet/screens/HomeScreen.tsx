import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMainNavigation } from '../../../app/navigation/use-main-navigation';
import { AppText, Avatar, Reveal, Screen } from '../../../components/ui';
import { greeting } from '../../../lib/format';
import { space } from '../../../theme';
import { targetAvailable } from '../../app-config/flags';
import { useAppConfig, useFlags } from '../../app-config/hooks';
import { HomeBanner } from '../../app-config/types';
import { useSignedInUser } from '../../auth/SessionProvider';
import { BannerCarousel } from '../../banners/components/BannerCarousel';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { useBannerAction } from '../../banners/use-banner-action';
import { PayAgain } from '../../pay-again/components/PayAgain';
import { CoinsChip } from '../../rewards/components/CoinsChip';
import { useRewardSummary } from '../../rewards/hooks';
import { BalanceCard } from '../components/BalanceCard';
import { QuickAction, QuickActions } from '../components/QuickActions';
import { RecentActivity } from '../components/RecentActivity';
import { useRefreshMoney } from '../hooks';

function RewardNudge({ locked, onOpen }: { locked: number; onOpen: () => void }) {
  return (
    <PromoBanner
      testID="reward-nudge"
      title={locked === 1 ? 'A reward card is waiting' : `${locked} reward cards are waiting`}
      body="Reveal them to see how many coins you won."
      art="GIFT"
      tone="AMBER"
      ctaLabel="Reveal now"
      onPress={onOpen}
    />
  );
}

export function HomeScreen() {
  const navigation = useMainNavigation();
  const user = useSignedInUser();
  const flags = useFlags();
  const config = useAppConfig();
  const openTarget = useBannerAction();
  const refreshMoney = useRefreshMoney();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshMoney(), config.refetch()]).finally(() => setRefreshing(false));
  };
  const rewards = useRewardSummary(flags.REWARDS);
  const lockedCards = flags.REWARDS ? rewards.data?.lockedCards ?? 0 : 0;
  const openRewards = () => navigation.navigate('Rewards', {});
  const banners = flags.HOME_BANNERS ? config.data?.banners ?? [] : [];
  const showCta = (banner: HomeBanner) => Boolean(banner.ctaLabel) && targetAvailable(banner.ctaTarget, flags);
  const actions: QuickAction[] = [
    ...(flags.SCAN_PAY
      ? [{ key: 'scan-and-pay', label: 'Scan & pay', icon: 'scan' as const, primary: true, onPress: () => navigation.navigate('Scan') }]
      : []),
    ...(flags.ADD_MONEY
      ? [{ key: 'add-money', label: 'Add money', icon: 'plus' as const, onPress: () => navigation.navigate('AddMoney') }]
      : []),
    ...(flags.REWARDS ? [{ key: 'rewards', label: 'Rewards', icon: 'gift' as const, onPress: openRewards }] : []),
    { key: 'passbook', label: 'Passbook', icon: 'history', onPress: () => navigation.navigate('Tabs', { screen: 'History' }) },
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
        {flags.REWARDS ? <CoinsChip onPress={openRewards} /> : null}
      </Reveal>
      <Reveal index={1}>
        <BalanceCard />
      </Reveal>
      <Reveal index={2}>
        <QuickActions actions={actions} />
      </Reveal>
      {lockedCards > 0 ? (
        <Reveal index={3}>
          <RewardNudge locked={lockedCards} onOpen={openRewards} />
        </Reveal>
      ) : null}
      {banners.length > 0 ? (
        <Reveal index={4}>
          <BannerCarousel
            banners={banners}
            showCta={showCta}
            onOpen={banner => banner.ctaTarget && openTarget(banner.ctaTarget)}
          />
        </Reveal>
      ) : null}
      <Reveal index={5}>
        {flags.PAY_AGAIN && flags.SCAN_PAY ? (
          <PayAgain
            canScan={flags.SCAN_PAY}
            onScan={() => navigation.navigate('Scan')}
            onPay={payee => navigation.navigate('Pay', { pa: payee.handle, pn: payee.name })}
          />
        ) : (
          <RecentActivity
            onOpen={paymentId => navigation.navigate('PaymentDetail', { paymentId })}
            onSeeAll={() => navigation.navigate('Tabs', { screen: 'History' })}
            onAddMoney={() => navigation.navigate('AddMoney')}
          />
        )}
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  greeting: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs },
  hello: { flex: 1 },
});
