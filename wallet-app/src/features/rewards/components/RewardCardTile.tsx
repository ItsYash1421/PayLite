import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { AppText, PillButton, Pressable } from '../../../components/ui';
import { formatDate, formatRupeesShort } from '../../../lib/format';
import { haptics } from '../../../lib/haptics';
import { useCountUp } from '../../../lib/use-count-up';
import { motion, radius, space, useTheme } from '../../../theme';
import { BannerArt } from '../../banners/components/BannerArt';
import { BANNER_TONES } from '../../banners/tones';
import { RewardCard } from '../types';
import { CoinGlyph } from './CoinGlyph';

const FLIP_MS = 420;
const TILE_HEIGHT = 200;
const BADGE = 40;

type Props = {
  card: RewardCard;
  revealing: boolean;
  onReveal: () => void;
  highlight?: boolean;
};

function Pattern() {
  const { colors } = useTheme();
  const rows = Array.from({ length: 11 }, (_, index) => index * 22 - 60);
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 160 200" preserveAspectRatio="xMidYMid slice">
      {rows.map(offset => (
        <Path key={offset} d={`M${offset} 0L${offset + 200} 200`} stroke={colors.onMarkSoft} strokeWidth={8} />
      ))}
    </Svg>
  );
}

function CoinsWon({ coins }: { coins: number }) {
  const shown = useCountUp(coins);
  return (
    <View style={styles.won} accessibilityLabel={`${coins} coins`}>
      <AppText variant="amount">+{shown}</AppText>
      <AppText variant="caption" tone="fgMuted">
        coins
      </AppText>
    </View>
  );
}

export function RewardCardTile({ card, revealing, onReveal, highlight }: Props) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const revealed = card.status === 'REVEALED';
  const flip = useSharedValue(revealed ? 180 : 0);
  const nudge = useSharedValue(1);

  useEffect(() => {
    if (revealed) {
      if (flip.value === 0) {
        haptics.success();
      }
      flip.value = reducedMotion ? 180 : withTiming(180, { duration: FLIP_MS });
    }
  }, [revealed, flip, reducedMotion]);

  useEffect(() => {
    if (highlight && !revealed && !reducedMotion) {
      nudge.value = withSequence(withSpring(1.05, motion.pop), withSpring(1, motion.pop));
    }
  }, [highlight, revealed, nudge, reducedMotion]);

  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${flip.value}deg` }, { scale: nudge.value }],
    opacity: flip.value > 90 ? 0 : 1,
  }));
  const back = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${flip.value - 180}deg` }],
    opacity: flip.value > 90 ? 1 : 0,
  }));

  const shop = card.merchantName ?? 'Your payment';
  const from = card.merchantName ? `Paid ${card.merchantName}` : 'Your payment';
  return (
    <Pressable
      testID={`reward-${card.id}`}
      accessibilityRole="button"
      accessibilityLabel={revealed ? `${card.coins} coins from ${from}` : `Reward card from ${from}. Tap to reveal`}
      accessibilityState={{ busy: revealing, disabled: revealed }}
      disabled={revealed || revealing}
      onPress={() => {
        haptics.tap();
        onReveal();
      }}
      style={styles.tile}>
      <Animated.View style={[styles.face, { backgroundColor: colors.mark }, front, revealing && styles.busy]}>
        <Pattern />
        <AppText variant="micro" tone="onMarkMuted" numberOfLines={1}>
          {from}
        </AppText>
        <View style={styles.gift}>
          <BannerArt art="GIFT" tone={BANNER_TONES.NAVY} size={72} />
        </View>
        <PillButton tone="light" block label={revealing ? 'Revealing…' : 'Tap to reveal'} />
      </Animated.View>
      <Animated.View style={[styles.face, styles.back, { backgroundColor: colors.surface, borderColor: colors.line }, back]}>
        <View style={styles.top}>
          <View style={[styles.badge, { backgroundColor: colors.warningSoft }]}>
            <CoinGlyph size={24} />
          </View>
          <AppText variant="micro" tone="fgMuted">
            {formatDate(card.revealedAt ?? card.createdAt)}
          </AppText>
        </View>
        {revealed && card.coins !== undefined ? <CoinsWon coins={card.coins} /> : null}
        <View style={[styles.foot, { borderTopColor: colors.line }]}>
          <AppText variant="captionStrong" numberOfLines={1}>
            {shop}
          </AppText>
          <AppText variant="micro" tone="fgMuted" numberOfLines={1}>
            On a {formatRupeesShort(card.paymentAmountPaise)} payment
          </AppText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, height: TILE_HEIGHT },
  face: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.lg,
    overflow: 'hidden',
    padding: space.md + 2,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  back: { borderWidth: 1 },
  busy: { opacity: 0.72 },
  gift: { alignItems: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  badge: { width: BADGE, height: BADGE, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  won: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  foot: { borderTopWidth: 1, paddingTop: space.sm + 2, gap: space.xxs },
});
