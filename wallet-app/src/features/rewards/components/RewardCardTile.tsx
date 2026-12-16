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
import { AppText, Pressable } from '../../../components/ui';
import { formatPaise } from '../../../lib/format';
import { haptics } from '../../../lib/haptics';
import { useCountUp } from '../../../lib/use-count-up';
import { motion, radius, space, useTheme } from '../../../theme';
import { BannerArt } from '../../banners/components/BannerArt';
import { BANNER_TONES } from '../../banners/tones';
import { RewardCard } from '../types';

const FLIP_MS = 420;
const TILE_HEIGHT = 168;

type Props = {
  card: RewardCard;
  revealing: boolean;
  onReveal: () => void;
  highlight?: boolean;
};

function Pattern() {
  const { colors } = useTheme();
  const rows = Array.from({ length: 9 }, (_, index) => index * 22 - 40);
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 160 168" preserveAspectRatio="xMidYMid slice">
      {rows.map(offset => (
        <Path key={offset} d={`M${offset} 0L${offset + 168} 168`} stroke={colors.onMarkSoft} strokeWidth={8} />
      ))}
    </Svg>
  );
}

function CoinsWon({ coins }: { coins: number }) {
  const shown = useCountUp(coins);
  return (
    <AppText variant="title" accessibilityLabel={`${coins} coins`}>
      +{shown}
    </AppText>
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
        <BannerArt art="GIFT" tone={BANNER_TONES.NAVY} size={56} />
        <View style={styles.copy}>
          <AppText variant="label" tone="onMark">
            {revealing ? 'Revealing…' : 'Tap to reveal'}
          </AppText>
          <AppText variant="micro" tone="onMarkMuted" numberOfLines={1}>
            {from}
          </AppText>
        </View>
      </Animated.View>
      <Animated.View style={[styles.face, styles.back, { backgroundColor: colors.warningSoft, borderColor: colors.line }, back]}>
        <BannerArt art="COINS" tone={BANNER_TONES.AMBER} size={48} />
        <View style={styles.copy}>
          {revealed && card.coins !== undefined ? <CoinsWon coins={card.coins} /> : null}
          <AppText variant="micro" tone="fgMuted" numberOfLines={1}>
            coins · {from} · {formatPaise(card.paymentAmountPaise)}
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
    padding: space.md,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
  },
  back: { borderWidth: 1 },
  busy: { opacity: 0.72 },
  copy: { gap: space.xxs },
});
