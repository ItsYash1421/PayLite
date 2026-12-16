import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMainNavigation } from '../../../app/navigation/use-main-navigation';
import { useStatusBarStyle } from '../../../app/navigation/use-status-bar-style';
import { AppText, Avatar, Reveal, Screen } from '../../../components/ui';
import { greeting } from '../../../lib/format';
import { space } from '../../../theme';
import { autoAdvanceMs, bannersIn, slotOf, targetAvailable } from '../../app-config/flags';
import { useAppConfig, useFlags } from '../../app-config/hooks';
import { HomeBanner } from '../../app-config/types';
import { useSignedInUser } from '../../auth/SessionProvider';
import { BannerCarousel } from '../../banners/components/BannerCarousel';
import { HeroCarousel } from '../../banners/components/HeroCarousel';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { useBannerAction } from '../../banners/use-banner-action';
import { PayAgain } from '../../pay-again/components/PayAgain';
import { CoinsChip } from '../../rewards/components/CoinsChip';
import { useRewardSummary } from '../../rewards/hooks';
import { BalanceCard } from '../components/BalanceCard';
import { PinnedHeader } from '../components/PinnedHeader';
import { QuickActions, QuickAction } from '../components/QuickActions';
import { RecentActivity } from '../components/RecentActivity';
import { useRefreshMoney } from '../hooks';
import { usePinnedOnScroll } from '../use-pinned-on-scroll';

const HERO_OVERLAP = 40;
const HEADER_HEIGHT = 48;

function RewardNudge({ locked, onOpen }: { locked: number; onOpen: () => void }) {
  return (
    <PromoBanner
      testID="reward-nudge"
      title={locked === 1 ? 'A reward card is waiting' : `${locked} reward cards are waiting`}
      body={locked === 1 ? 'Reveal it to see how many coins you won.' : 'Reveal them to see how many coins you won.'}
      art="GIFT"
      tone="AMBER"
      ctaLabel="Reveal now"
      onPress={onOpen}
    />
  );
}

type HeaderProps = { name: string; onHero: boolean; showCoins: boolean; onOpenRewards: () => void };

function HomeHeader({ name, onHero, showCoins, onOpenRewards }: HeaderProps) {
  return (
    <View style={styles.header}>
      <Avatar name={name} tone="brand" />
      <View style={styles.hello}>
        <AppText variant="caption" tone={onHero ? 'onMarkMuted' : 'fgMuted'}>
          {greeting()}
        </AppText>
        <AppText variant="headline" tone={onHero ? 'onMark' : 'fg'} numberOfLines={1}>
          {name}
        </AppText>
      </View>
      {showCoins ? <CoinsChip onPress={onOpenRewards} onHero={onHero} /> : null}
    </View>
  );
}

export function HomeScreen() {
  const navigation = useMainNavigation();
  const user = useSignedInUser();
  const flags = useFlags();
  const config = useAppConfig();
  const openTarget = useBannerAction();
  const refreshMoney = useRefreshMoney();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshMoney(), config.refetch()]).finally(() => setRefreshing(false));
  };
  const rewards = useRewardSummary(flags.REWARDS);
  const lockedCards = flags.REWARDS ? rewards.data?.lockedCards ?? 0 : 0;
  const openRewards = () => navigation.navigate('Rewards', {});
  const heroes = flags.HOME_HERO ? bannersIn(config.data, 'HERO') : [];
  const strip = flags.HOME_BANNERS ? bannersIn(config.data, 'STRIP') : [];
  const hasHero = heroes.length > 0;
  const { scrollRef, scrollY, pinned } = usePinnedOnScroll(HEADER_HEIGHT + space.sm);
  useStatusBarStyle(hasHero && !pinned ? 'light' : null);
  const canOpen = (banner: HomeBanner) => Boolean(banner.ctaTarget) && targetAvailable(banner.ctaTarget, flags);
  const open = (banner: HomeBanner) => banner.ctaTarget && openTarget(banner.ctaTarget);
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
  const header = (
    <HomeHeader name={user.fullName} onHero={hasHero} showCoins={flags.REWARDS} onOpenRewards={openRewards} />
  );
  return (
    <View style={styles.fill}>
    <Screen scroll edges={[]} padded={false} refreshing={refreshing} onRefresh={refresh} scrollRef={scrollRef}>
      {hasHero ? (
        <View>
          <HeroCarousel
            banners={heroes}
            autoAdvanceMs={autoAdvanceMs(slotOf(config.data, 'HERO'))}
            canOpen={canOpen} onOpen={open} dotsInset={HERO_OVERLAP + space.sm + 2} />
          <View pointerEvents="box-none" style={[styles.overHero, { top: insets.top + space.xs }]}>
            {header}
          </View>
        </View>
      ) : (
        <Reveal index={0} style={[styles.plainHeader, { paddingTop: insets.top + space.sm }]}>
          {header}
        </Reveal>
      )}
      <View style={[styles.body, hasHero && styles.overlap]}>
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
        {strip.length > 0 ? (
          <Reveal index={4}>
            <BannerCarousel
              banners={strip}
              autoAdvanceMs={autoAdvanceMs(slotOf(config.data, 'STRIP'))}
              showCta={canOpen} onOpen={open} />
          </Reveal>
        ) : null}
        <Reveal index={5}>
          {flags.PAY_AGAIN && flags.SCAN_PAY ? (
            <PayAgain
              canScan={flags.SCAN_PAY}
              onScan={() => navigation.navigate('Scan')}
              onHistory={() => navigation.navigate('Tabs', { screen: 'History' })}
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
      </View>
    </Screen>
    <PinnedHeader
      scrollY={scrollY}
      showAfter={HEADER_HEIGHT + space.sm}
      pinned={pinned}
      name={user.fullName}
      showCoins={flags.REWARDS}
      onOpenProfile={() => navigation.navigate('Tabs', { screen: 'Profile' })}
      onOpenRewards={openRewards}
    />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  hello: { flex: 1 },
  overHero: { position: 'absolute', left: space.lg, right: space.lg },
  plainHeader: { paddingHorizontal: space.lg + space.xs },
  body: { paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.xxl, gap: space.lg },
  overlap: { marginTop: -HERO_OVERLAP, paddingTop: 0 },
});
