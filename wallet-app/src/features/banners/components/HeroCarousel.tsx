import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';
import { Pressable } from '../../../components/ui';
import { resolveImageUrl } from '../../../lib/image-url';
import { motion, radius, space, useTheme } from '../../../theme';
import { HomeBanner } from '../../app-config/types';
import { FadeInImage } from './FadeInImage';

export const HERO_RATIO = 460 / 375;
const ZOOM_WITHOUT_TIMER_MS = 6000;
const DOT = 6;
const DOT_ACTIVE = 20;

type Props = {
  banners: HomeBanner[];
  autoAdvanceMs: number;
  canOpen: (banner: HomeBanner) => boolean;
  onOpen: (banner: HomeBanner) => void;
  dotsInset: number;
};

function HeroDot({ active }: { active: boolean }) {
  const { colors } = useTheme();
  const grow = useAnimatedStyle(() => ({ width: withSpring(active ? DOT_ACTIVE : DOT, motion.settle) }));
  return <Animated.View style={[styles.dot, { backgroundColor: active ? colors.onMark : colors.onHeroFaint }, grow]} />;
}

type SlideProps = {
  banner: HomeBanner;
  width: number;
  height: number;
  active: boolean;
  zoomForMs: number;
  onPress?: () => void;
};

function HeroSlide({ banner, width, height, active, zoomForMs, onPress }: SlideProps) {
  const { colors } = useTheme();
  const uri = resolveImageUrl(banner.imageUrl);
  const label = `${banner.title}. ${banner.body}`;
  const picture = (
    <View style={[styles.slide, { width, height, backgroundColor: colors.heroBase }]}>
      {uri ? <FadeInImage uri={uri} style={{ width, height }} zoomed={active} zoomForMs={zoomForMs} /> : null}
    </View>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={label}>
        {picture}
      </View>
    );
  }
  return (
    <Pressable
      testID={`hero-${banner.id}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={banner.ctaLabel}
      pressedScale={0.99}
      onPress={onPress}>
      {picture}
    </Pressable>
  );
}

export function HeroCarousel({ banners, autoAdvanceMs, canOpen, onOpen, dotsInset }: Props) {
  const { width } = useWindowDimensions();
  const height = Math.round(width * HERO_RATIO);
  const reducedMotion = useReducedMotion();
  const list = useRef<FlatList<HomeBanner>>(null);
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (banners.length < 2 || autoAdvanceMs === 0 || dragging || reducedMotion) {
      return;
    }
    const timer = setTimeout(() => {
      const next = (index + 1) % banners.length;
      list.current?.scrollToOffset({ offset: next * width, animated: true });
      setIndex(next);
    }, autoAdvanceMs);
    return () => clearTimeout(timer);
  }, [autoAdvanceMs, banners.length, dragging, index, reducedMotion, width]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setDragging(false);
    setIndex(Math.max(0, Math.min(banners.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))));
  };

  return (
    <View style={{ height }} accessibilityLabel="Featured">
      <FlatList
        ref={list}
        data={banners}
        keyExtractor={banner => banner.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setDragging(true)}
        onMomentumScrollEnd={settle}
        getItemLayout={(_, position) => ({ length: width, offset: width * position, index: position })}
        renderItem={({ item, index: position }) => (
          <HeroSlide
            banner={item}
            width={width}
            height={height}
            active={position === index}
            zoomForMs={(autoAdvanceMs || ZOOM_WITHOUT_TIMER_MS) + 1500}
            onPress={canOpen(item) ? () => onOpen(item) : undefined}
          />
        )}
      />
      {banners.length > 1 ? (
        <View pointerEvents="none" style={[styles.dots, { bottom: dotsInset }]}>
          {banners.map((banner, position) => (
            <HeroDot key={banner.id} active={position === index} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { overflow: 'hidden' },
  dots: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: space.xs + 2 },
  dot: { height: DOT, borderRadius: radius.pill },
});
