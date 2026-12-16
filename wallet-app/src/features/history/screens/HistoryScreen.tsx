import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Card, EmptyState, PageTitle, Segmented, SkeletonRows } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { formatTime } from '../../../lib/format';
import { radius, space, useTheme } from '../../../theme';
import { PaymentRow } from '../components/PaymentRow';
import { groupByDay, HistoryFilter } from '../group';
import { usePaymentHistory } from '../hooks';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'added', label: 'Added' },
];

export function HistoryScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const history = usePaymentHistory();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const payments = useMemo(() => history.data?.pages.flatMap(page => page.items) ?? [], [history.data]);
  const sections = useMemo(() => groupByDay(payments, filter), [payments, filter]);
  const refresh = async () => {
    setRefreshing(true);
    await history.refetch().finally(() => setRefreshing(false));
  };
  const loadMore = () => {
    if (history.hasNextPage && !history.isFetchingNextPage) {
      history.fetchNextPage();
    }
  };

  const body = () => {
    if (history.isPending) {
      return (
        <View style={styles.padded}>
          <Card padded={false}>
            <SkeletonRows count={6} />
          </Card>
        </View>
      );
    }
    if (history.isError) {
      return (
        <EmptyState
          icon="alert"
          tone="danger"
          title="Couldn't load your history"
          message={errorMessage(history.error)}
          actionLabel="Try again"
          onAction={() => history.refetch()}
        />
      );
    }
    return (
      <SectionList
        sections={sections}
        keyExtractor={payment => payment.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
        renderSectionHeader={({ section }) => (
          <AppText variant="captionStrong" tone="fgMuted" style={styles.day} accessibilityRole="header">
            {section.title}
          </AppText>
        )}
        renderItem={({ item, index, section }) => (
          <View
            style={[
              styles.cell,
              { backgroundColor: colors.surface, borderColor: colors.line },
              index === 0 && styles.first,
              index === section.data.length - 1 && styles.last,
            ]}>
            <PaymentRow
              payment={item}
              timeOnly={formatTime}
              divider={index < section.data.length - 1}
              onPress={() => navigation.navigate('PaymentDetail', { paymentId: item.id })}
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon="history"
            title={filter === 'all' ? 'No payments yet' : 'Nothing here yet'}
            message={
              filter === 'all'
                ? 'Payments and money you add show up here.'
                : 'Try another filter, or pull down to refresh.'
            }
          />
        }
        ListFooterComponent={
          history.isFetchingNextPage ? <ActivityIndicator style={styles.more} color={colors.accent} /> : undefined
        }
      />
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.fill, { backgroundColor: colors.bg }]}>
      <PageTitle>History</PageTitle>
      <View style={styles.filters}>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} />
      </View>
      {body()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  filters: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  padded: { paddingHorizontal: space.lg },
  list: { paddingHorizontal: space.lg, paddingBottom: space.xxl, flexGrow: 1 },
  day: { paddingTop: space.md, paddingBottom: space.sm },
  cell: { borderLeftWidth: 1, borderRightWidth: 1, overflow: 'hidden' },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  more: { paddingVertical: space.lg },
});
