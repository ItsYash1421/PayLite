import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMainNavigation } from '../../../app/navigation/use-main-navigation';
import {
  AppText,
  Card,
  DateRangeSheet,
  PageTitle,
  PeriodChips,
  QueryView,
  Reveal,
  Screen,
  Skeleton,
} from '../../../components/ui';
import { describeRange } from '../../../lib/calendar';
import { formatPaise } from '../../../lib/format';
import { space } from '../../../theme';
import { useFlags } from '../../app-config/hooks';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { useRefreshMoney } from '../../wallet/hooks';
import { ShareList } from '../components/ShareList';
import { SpendChart } from '../components/SpendChart';
import { SpendTotal } from '../components/SpendTotal';
import { useSpends } from '../hooks';
import {
  BucketScale,
  bucketTitle,
  categoryLabel,
  choiceKey,
  LAST_7_DAYS,
  scaleOf,
  SpendChoice,
  spendOptions,
} from '../present';
import { SpendBucket, Spends } from '../types';

function plural(count: number, word: string): string {
  return count === 1 ? `1 ${word}` : `${count} ${word}s`;
}

function SpendsBody({ spends, scale }: { spends: Spends; scale: BucketScale }) {
  const navigation = useMainNavigation();
  const flags = useFlags();
  const [selected, setSelected] = useState(spends.buckets.length - 1);
  useEffect(() => setSelected(spends.buckets.length - 1), [spends.from, spends.to, spends.buckets.length]);
  const bucket = spends.buckets[selected] ?? spends.buckets[spends.buckets.length - 1];
  const describe = (item: SpendBucket) => `${bucketTitle(item, scale)}: ${formatPaise(item.totalPaise)}`;

  if (spends.totalPaise === 0) {
    return (
      <Reveal index={1}>
        <PromoBanner
          testID="spends-empty"
          title={spends.period === 'CUSTOM' ? 'Nothing spent on these dates' : 'Nothing spent here yet'}
          body={
            spends.period === 'CUSTOM'
              ? 'Try other dates, or pay a shop with GenzPay to see it here.'
              : 'Pay a shop with GenzPay and your spends show up here by day and month.'
          }
          art="CHART"
          tone="GREEN"
          ctaLabel={flags.SCAN_PAY ? 'Scan & pay' : undefined}
          onPress={flags.SCAN_PAY ? () => navigation.navigate('Scan') : undefined}
        />
      </Reveal>
    );
  }

  return (
    <>
      <Reveal index={1}>
        <Card style={styles.card}>
          <SpendTotal spends={spends} />
          <View style={styles.selection}>
            <AppText variant="captionStrong" tone="fgMuted">
              {bucketTitle(bucket, scale)}
            </AppText>
            <AppText variant="label">
              {formatPaise(bucket.totalPaise)} · {plural(bucket.count, 'payment')}
            </AppText>
          </View>
          <SpendChart buckets={spends.buckets} scale={scale} selected={selected} onSelect={setSelected} describe={describe} />
        </Card>
      </Reveal>
      {spends.categories.length > 0 ? (
        <Reveal index={2}>
          <Card style={styles.card}>
            <AppText variant="label" accessibilityRole="header" style={styles.heading}>
              Where it went
            </AppText>
            <ShareList
              total={spends.totalPaise}
              rows={spends.categories.map(category => ({
                key: category.category,
                title: categoryLabel(category.category),
                subtitle: plural(category.count, 'payment'),
                totalPaise: category.totalPaise,
              }))}
            />
          </Card>
        </Reveal>
      ) : null}
      {spends.topShops.length > 0 ? (
        <Reveal index={3}>
          <Card style={styles.card}>
            <AppText variant="label" accessibilityRole="header" style={styles.heading}>
              Top shops
            </AppText>
            <ShareList
              total={spends.totalPaise}
              rows={spends.topShops.map(shop => ({
                key: shop.merchantId,
                title: shop.name,
                subtitle: plural(shop.count, 'payment'),
                totalPaise: shop.totalPaise,
              }))}
            />
          </Card>
        </Reveal>
      ) : null}
    </>
  );
}

export function SpendsScreen() {
  const [choice, setChoice] = useState<SpendChoice>(LAST_7_DAYS);
  const [pickingDates, setPickingDates] = useState(false);
  const spends = useSpends(choice);
  const refreshMoney = useRefreshMoney();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await refreshMoney().finally(() => setRefreshing(false));
  };
  return (
    <Screen scroll edges={['top']} padded={false} refreshing={refreshing} onRefresh={refresh}>
      <PageTitle>Spends</PageTitle>
      <Reveal index={0}>
        <PeriodChips
          options={spendOptions(choice)}
          value={choiceKey(choice)}
          onChange={key => (key === 'CUSTOM' ? setPickingDates(true) : setChoice({ kind: 'preset', period: key }))}
          inset={space.lg}
        />
      </Reveal>
      <View style={styles.body}>
        {spends.data ? (
          <AppText testID="spends-range" variant="caption" tone="fgMuted" style={styles.range}>
            {describeRange({ from: spends.data.from, to: spends.data.to })}
          </AppText>
        ) : null}
        <QueryView
          query={spends}
          loading={
            <Card style={styles.card}>
              <Skeleton width="50%" height={32} />
              <Skeleton height={180} />
            </Card>
          }>
          {data => <SpendsBody spends={data} scale={scaleOf(data)} />}
        </QueryView>
      </View>
      {pickingDates ? (
        <DateRangeSheet
          initial={choice.kind === 'custom' ? choice.range : undefined}
          onClose={picked => {
            setPickingDates(false);
            if (picked) {
              setChoice({ kind: 'custom', range: picked });
            }
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.lg, gap: space.lg, paddingBottom: space.xxl },
  card: { gap: space.lg },
  selection: { gap: space.xxs },
  heading: { fontSize: 15 },
  range: { marginTop: -space.sm },
});
