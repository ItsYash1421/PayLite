import React, { useEffect, useRef, useState } from 'react';
import { FlatList, NativeScrollEvent, NativeSyntheticEvent, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useReducedMotion } from 'react-native-reanimated';
import { motion, radius, space, useTheme } from '../../../theme';
import { HomeBanner } from '../../app-config/types';
import { ImageBannerCard } from './ImageBannerCard';
import { PromoBanner } from './PromoBanner';

const DOT = 6;
const DOT_ACTIVE = 18;
const PEEK = 28;

type Props = {
  banners: HomeBanner[];
  autoAdvanceMs: number;
  showCta: (banner: HomeBanner) => boolean;
  onOpen: (banner: HomeBanner) => void;
};

function Dot({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const style = useAnimatedStyle(() => ({ width: withSpring(active ? DOT_ACTIVE : DOT, motion.settle) }));
  return <Animated.View style={[styles.dot, { backgroundColor: active ? colors.accent : colors.line }, style]} />;
}

export function BannerCarousel({ banners, autoAdvanceMs, showCta, onOpen }: Props) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const list = useRef<FlatList<HomeBanner>>(null);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const slide = width - space.lg * 2 - (banners.length > 1 ? PEEK : 0);
  const step = slide + space.md;

  useEffect(() => {
    if (banners.length < 2 || autoAdvanceMs === 0 || dragging || reducedMotion) {
      return;
    }
    const timer = setTimeout(() => {
      const next = (index + 1) % banners.length;
      list.current?.scrollToOffset({ offset: next * step, animated: true });
      setIndex(next);
    }, autoAdvanceMs);
    return () => clearTimeout(timer);
  }, [autoAdvanceMs, banners.length, dragging, index, reducedMotion, step]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setDragging(false);
    setIndex(Math.max(0, Math.min(banners.length - 1, Math.round(event.nativeEvent.contentOffset.x / step))));
  };

  return (
    <View style={styles.root} accessibilityLabel="Offers and tips">
      <FlatList
        ref={list}
        data={banners}
        keyExtractor={banner => banner.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        decelerationRate="fast"
        disableIntervalMomentum
        style={styles.track}
        contentContainerStyle={[styles.content, banners.length > 1 && { paddingRight: space.lg + PEEK }]}
        onScrollBeginDrag={() => setDragging(true)}
        onMomentumScrollEnd={settle}
        renderItem={({ item }) =>
          item.imageUrl ? (
            <ImageBannerCard banner={item} width={slide} onPress={showCta(item) ? () => onOpen(item) : undefined} />
          ) : (
            <View style={{ width: slide }}>
              <PromoBanner
                testID={`banner-${item.id}`}
                title={item.title}
                body={item.body}
                art={item.art}
                tone={item.tone}
                ctaLabel={showCta(item) ? item.ctaLabel : undefined}
                onPress={showCta(item) ? () => onOpen(item) : undefined}
              />
            </View>
          )
        }
      />
      {banners.length > 1 ? (
        <View style={styles.dots}>
          {banners.map((banner, position) => (
            <Dot key={banner.id} active={position === index} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.sm },
  track: { marginHorizontal: -space.lg },
  content: { paddingHorizontal: space.lg, gap: space.md },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: space.xs + 2 },
  dot: { height: DOT, borderRadius: radius.pill },
});
