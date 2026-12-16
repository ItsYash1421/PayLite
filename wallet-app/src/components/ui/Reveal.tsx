import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { motion } from '../../theme';

type Props = { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> };

const MAX_STAGGERED = 8;

export function Reveal({ index = 0, children, style }: Props) {
  const entering = FadeInDown.delay(Math.min(index, MAX_STAGGERED) * motion.stagger)
    .springify()
    .damping(motion.settle.damping)
    .stiffness(motion.settle.stiffness)
    .mass(motion.settle.mass);
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}
