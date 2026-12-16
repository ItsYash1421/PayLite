import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptics } from '../../lib/haptics';
import { motion, radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

type Tone = 'success' | 'danger' | 'info';
type ToastMessage = { id: number; text: string; tone: Tone };
type ShowToast = (text: string, tone?: Tone) => void;

const ToastContext = createContext<ShowToast>(() => undefined);
const VISIBLE_MS = 3200;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const counter = useRef(0);
  const show = useCallback<ShowToast>((text, tone = 'info') => {
    counter.current += 1;
    setToast({ id: counter.current, text, tone });
  }, []);
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(current => (current?.id === toast.id ? null : current)), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <ToastView key={toast.id} toast={toast} /> : null}
    </ToastContext.Provider>
  );
}

function ToastView({ toast }: { toast: ToastMessage }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (toast.tone === 'success') {
      haptics.success();
    } else if (toast.tone === 'danger') {
      haptics.error();
    }
  }, [toast.tone]);
  const icon = toast.tone === 'success' ? 'check' : toast.tone === 'danger' ? 'alert' : 'bell';
  const tone = toast.tone === 'success' ? 'success' : toast.tone === 'danger' ? 'danger' : 'accentStrong';
  return (
    <View pointerEvents="none" style={[styles.host, { top: insets.top + space.sm }]}>
      <Animated.View
        entering={FadeInUp.springify().damping(motion.settle.damping).stiffness(motion.settle.stiffness)}
        exiting={FadeOutUp.duration(180)}
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[styles.toast, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <Icon name={icon} tone={tone} size={20} />
        <AppText variant="bodyStrong" style={styles.text}>
          {toast.text}
        </AppText>
      </Animated.View>
    </View>
  );
}

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    maxWidth: 420,
  },
  text: { flexShrink: 1 },
});
