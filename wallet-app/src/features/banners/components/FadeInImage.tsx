import React, { useEffect } from 'react';
import { ImageStyle, StyleProp } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type Props = {
  uri: string;
  style: StyleProp<ImageStyle>;
  zoomed?: boolean;
  zoomForMs?: number;
};

const FADE_MS = 280;
const ZOOM = 1.06;

export function FadeInImage({ uri, style, zoomed = false, zoomForMs = 6000 }: Props) {
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(0);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    scale.value = zoomed
      ? withTiming(ZOOM, { duration: zoomForMs, easing: Easing.out(Easing.quad) })
      : withTiming(1, { duration: FADE_MS });
  }, [zoomed, zoomForMs, reducedMotion, scale]);
  const animated = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ scale: scale.value }] }));
  return (
    <Animated.Image
      source={{ uri }}
      resizeMode="cover"
      accessibilityIgnoresInvertColors
      onLoad={() => {
        shown.value = reducedMotion ? 1 : withTiming(1, { duration: FADE_MS });
      }}
      style={[style, animated]}
    />
  );
}
