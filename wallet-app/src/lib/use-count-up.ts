import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';
import { motion } from '../theme';
import { countUpValue } from './count-up';

export function useCountUp(target: number, duration: number = motion.countUp) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? target : 0);
  const current = useRef(value);
  useEffect(() => {
    if (reduceMotion) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    const startedAt = Date.now();
    let frame = 0;
    const step = () => {
      const progress = (Date.now() - startedAt) / duration;
      const next = countUpValue(from, target, progress);
      current.current = next;
      setValue(next);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduceMotion]);
  return value;
}
