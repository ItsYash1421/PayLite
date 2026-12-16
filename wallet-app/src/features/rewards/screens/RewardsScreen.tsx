import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MainScreenProps } from '../../../app/navigation/types';
import { CardHeader, EmptyState, Header, QueryView, Reveal, Screen, Skeleton, useToast } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { haptics } from '../../../lib/haptics';
import { space } from '../../../theme';
import { useFlags } from '../../app-config/hooks';
import { PromoBanner } from '../../banners/components/PromoBanner';
import { CoinsSummary } from '../components/CoinsSummary';
import { HowItWorks } from '../components/HowItWorks';
import { RedeemSheet } from '../components/RedeemSheet';
import { RewardCardTile } from '../components/RewardCardTile';
import { useRedeemCoins, useRevealCard, useRewardCards, useRewardSummary } from '../hooks';
import { RewardCard } from '../types';

function pairs(cards: RewardCard[]): RewardCard[][] {
  const rows: RewardCard[][] = [];
  for (let index = 0; index < cards.length; index += 2) {
    rows.push(cards.slice(index, index + 2));
  }
  return rows;
}

export function RewardsScreen({ navigation, route }: MainScreenProps<'Rewards'>) {
  const flags = useFlags();
  const toast = useToast();
  const summary = useRewardSummary(flags.REWARDS);
  const cards = useRewardCards();
  const reveal = useRevealCard();
  const redeem = useRedeemCoins();
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const confirmRedeem = () => {
    if (!summary.data) {
      return;
    }
    setRedeemError(null);
    redeem.mutate(summary.data.coins, {
      onSuccess: result => {
        setRedeemOpen(false);
        haptics.success();
        toast(`${result.amountDisplay} added to your wallet`, 'success');
      },
      onError: caught => setRedeemError(errorMessage(caught)),
    });
  };

  const lockedCount = cards.data?.items.filter(card => card.status === 'LOCKED').length ?? 0;

  const revealCard = (card: RewardCard) =>
    reveal.mutate(card.id, { onError: caught => toast(errorMessage(caught), 'danger') });

  if (!flags.REWARDS) {
    return (
      <Screen header={<Header title="Rewards" onBack={navigation.goBack} />}>
        <EmptyState icon="alert" title="Rewards are paused" message="Coins and reward cards are switched off for now. Check back soon." />
      </Screen>
    );
  }

  return (
    <Screen scroll header={<Header title="Rewards" onBack={navigation.goBack} />}>
      <Reveal index={0}>
        <QueryView query={summary} loading={<Skeleton height={132} />}>
          {data => (
            <CoinsSummary
              summary={data}
              onRedeem={() => {
                setRedeemError(null);
                setRedeemOpen(true);
              }}
            />
          )}
        </QueryView>
      </Reveal>
      {summary.data ? (
        <Reveal index={1}>
          <HowItWorks
            minRedeemCoins={summary.data.minRedeemCoins}
            redeemValuePaise={summary.data.minRedeemCoins * summary.data.coinValuePaise}
          />
        </Reveal>
      ) : null}
      <Reveal index={2} style={styles.section}>
        <CardHeader
          title="Reward cards"
          count={cards.data?.items.length || undefined}
          note={lockedCount > 0 ? `${lockedCount} to reveal` : undefined}
          inset={false}
        />
        <QueryView
          query={cards}
          loading={
            <View style={styles.row}>
              <View style={styles.spacer}>
                <Skeleton height={200} />
              </View>
              <View style={styles.spacer}>
                <Skeleton height={200} />
              </View>
            </View>
          }
          isEmpty={page => page.items.length === 0}
          empty={
            <PromoBanner
              testID="rewards-empty"
              title="Win your first reward card"
              body="Pay any shop ₹10 or more and a card with up to 100 coins is yours to reveal."
              art="GIFT"
              tone="NAVY"
              ctaLabel={flags.SCAN_PAY ? 'Scan & pay' : undefined}
              onPress={flags.SCAN_PAY ? () => navigation.navigate('Scan') : undefined}
            />
          }>
          {page => (
            <View style={styles.grid}>
              {pairs(page.items).map(row => (
                <View key={row[0].id} style={styles.row}>
                  {row.map(card => (
                    <RewardCardTile
                      key={card.id}
                      card={card}
                      highlight={card.id === route.params?.revealCardId}
                      revealing={reveal.isPending && reveal.variables === card.id}
                      onReveal={() => revealCard(card)}
                    />
                  ))}
                  {row.length === 1 ? <View style={styles.spacer} /> : null}
                </View>
              ))}
            </View>
          )}
        </QueryView>
      </Reveal>
      {summary.data ? (
        <RedeemSheet
          visible={redeemOpen}
          coins={summary.data.coins}
          valuePaise={summary.data.coinsValuePaise}
          busy={redeem.isPending}
          error={redeemError}
          onClose={() => setRedeemOpen(false)}
          onRedeem={confirmRedeem}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md, paddingTop: space.xs },
  grid: { gap: space.md },
  row: { flexDirection: 'row', gap: space.md },
  spacer: { flex: 1 },
});
