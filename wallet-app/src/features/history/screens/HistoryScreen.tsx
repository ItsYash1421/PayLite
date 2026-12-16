import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, Card, ChipButton, EmptyState, PageTitle, Segmented, SkeletonRows } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { formatTime } from '../../../lib/format';
import { radius, space, useTheme } from '../../../theme';
import { describeRange } from '../../../lib/calendar';
import { DateRangeSheet } from '../components/DateRangeSheet';
import { ExportSheet } from '../components/ExportSheet';
import { PaymentRow } from '../components/PaymentRow';
import { PeriodChips } from '../components/PeriodChips';
import { groupByDay, HistoryFilter } from '../group';
import { usePaymentHistory } from '../hooks';
import { ALL_TIME, keyOf, PeriodChoice, periodOptions, rangeOf, statementChoiceFor } from '../periods';

const FILTERS: { value: HistoryFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'added', label: 'Added' },
];

export function HistoryScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const [choice, setChoice] = useState<PeriodChoice>(ALL_TIME);
  const range = useMemo(() => rangeOf(choice), [choice]);
  const history = usePaymentHistory(range);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [exporting, setExporting] = useState(false);
  const [pickingDates, setPickingDates] = useState(false);
  const narrowed = filter !== 'all' || range !== undefined;
  const total = history.data?.pages[0]?.totalItems;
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
    if (history.isPending && !history.data) {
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
        key={range ? `${range.from}-${range.to}` : 'all'}
        style={history.isPlaceholderData && styles.stale}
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
            title={range && filter === 'all' ? 'Nothing on these dates' : narrowed ? 'Nothing in this view' : 'No payments yet'}
            message={
              narrowed
                ? 'Try other dates or another filter, or pull down to refresh.'
                : 'Payments and money you add show up here.'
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
      <View style={styles.titleRow}>
        <View style={styles.fill}>
          <PageTitle>History</PageTitle>
        </View>
        <ChipButton
          testID="open-export"
          icon="download"
          label="Statement"
          accessibilityLabel="Download statement"
          onPress={() => setExporting(true)}
        />
      </View>
      <View style={styles.filters}>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} />
      </View>
      <View style={styles.periods}>
        <PeriodChips
          options={periodOptions(choice, true)}
          value={keyOf(choice)}
          onChange={key => (key === 'custom' ? setPickingDates(true) : setChoice({ kind: 'preset', period: key }))}
          inset={space.lg}
        />
        {range ? (
          <AppText testID="history-range" variant="micro" tone="fgMuted" style={styles.range}>
            {describeRange(range)}
            {filter === 'all' && total !== undefined && total > 0 && !history.isPlaceholderData
              ? ` · ${total} ${total === 1 ? 'entry' : 'entries'}`
              : ''}
          </AppText>
        ) : null}
      </View>
      {body()}
      {exporting ? (
        <ExportSheet initialChoice={statementChoiceFor(choice)} onClose={() => setExporting(false)} />
      ) : null}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingRight: space.lg },
  filters: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  periods: { paddingBottom: space.xs, gap: space.sm },
  range: { paddingHorizontal: space.lg },
  stale: { opacity: 0.5 },
  padded: { paddingHorizontal: space.lg },
  list: { paddingHorizontal: space.lg, paddingBottom: space.xxl, flexGrow: 1 },
  day: { paddingTop: space.md, paddingBottom: space.sm },
  cell: { borderLeftWidth: 1, borderRightWidth: 1, overflow: 'hidden' },
  first: { borderTopWidth: 1, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomWidth: 1, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  more: { paddingVertical: space.lg },
});
