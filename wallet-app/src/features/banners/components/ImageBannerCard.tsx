import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '../../../components/ui';
import { resolveImageUrl } from '../../../lib/image-url';
import { radius, useTheme } from '../../../theme';
import { HomeBanner } from '../../app-config/types';
import { FadeInImage } from './FadeInImage';

export const STRIP_RATIO = 120 / 343;

type Props = { banner: HomeBanner; width: number; onPress?: () => void };

export function ImageBannerCard({ banner, width, onPress }: Props) {
  const { colors } = useTheme();
  const uri = resolveImageUrl(banner.imageUrl);
  const height = Math.round(width * STRIP_RATIO);
  const label = `${banner.title}. ${banner.body}`;
  const picture = (
    <View style={[styles.card, { width, height, backgroundColor: colors.heroBase }]}>
      {uri ? <FadeInImage uri={uri} style={{ width, height }} /> : null}
    </View>
  );
  if (!onPress) {
    return (
      <View testID={`banner-${banner.id}`} accessible accessibilityRole="image" accessibilityLabel={label}>
        {picture}
      </View>
    );
  }
  return (
    <Pressable
      testID={`banner-${banner.id}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={banner.ctaLabel}
      pressedScale={0.98}
      onPress={onPress}>
      {picture}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden' },
});
