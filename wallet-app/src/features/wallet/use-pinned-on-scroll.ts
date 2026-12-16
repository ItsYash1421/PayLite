import { useState } from 'react';
import Animated, { useAnimatedReaction, useAnimatedRef, useScrollOffset } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

export function usePinnedOnScroll(showAfter: number) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollY = useScrollOffset(scrollRef);
  const [pinned, setPinned] = useState(false);
  useAnimatedReaction(
    () => scrollY.value > showAfter,
    (now, before) => {
      if (now !== before) {
        scheduleOnRN(setPinned, now);
      }
    },
  );
  return { scrollRef, scrollY, pinned };
}
