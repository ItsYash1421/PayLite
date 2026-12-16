import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { AppText, Icon, Pressable } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';
import { BannerTone } from '../../app-config/types';
import { BANNER_TONES } from '../tones';
import { ArtName, BannerArt } from './BannerArt';

type Props = {
  title: string;
  body: string;
  art: ArtName;
  tone: BannerTone;
  ctaLabel?: string;
  imageUrl?: string;
  onPress?: () => void;
  testID?: string;
};

const ART_SIZE = 72;

export function PromoBanner({ title, body, art, tone, ctaLabel, imageUrl, onPress, testID }: Props) {
  const { colors } = useTheme();
  const style = BANNER_TONES[tone];
  const content = (
    <View style={[styles.card, { backgroundColor: colors[style.card] }]}>
      <View style={styles.copy}>
        <AppText variant="label" tone={style.title} numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
        <AppText variant="caption" tone={style.body} numberOfLines={2}>
          {body}
        </AppText>
        {ctaLabel ? (
          <View style={styles.cta}>
            <AppText variant="captionStrong" tone={style.cta}>
              {ctaLabel}
            </AppText>
            <Icon name="chevron" tone={style.cta} size={14} strokeWidth={2.4} />
          </View>
        ) : null}
      </View>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} accessibilityIgnoresInvertColors />
      ) : (
        <BannerArt art={art} tone={style} size={ART_SIZE} />
      )}
    </View>
  );
  if (!onPress) {
    return <View testID={testID}>{content}</View>;
  }
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${body}`}
      accessibilityHint={ctaLabel}
      onPress={onPress}
      pressedScale={0.98}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.lg, padding: space.lg, minHeight: 104 },
  copy: { flex: 1, gap: space.xxs },
  title: { fontSize: 15 },
  cta: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, marginTop: space.xs + 2 },
  image: { width: ART_SIZE, height: ART_SIZE, borderRadius: 20 },
});
