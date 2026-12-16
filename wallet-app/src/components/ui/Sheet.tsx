import React, { useEffect, useRef } from 'react';
import { Modal, Platform, Pressable as RNPressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { motion, radius, space, useTheme } from '../../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  dismissable?: boolean;
  onDismissed?: () => void;
};

export function Sheet({ visible, onClose, children, dismissable = true, onDismissed }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const wasVisible = useRef(visible);
  useEffect(() => {
    if (wasVisible.current && !visible && Platform.OS !== 'ios') {
      onDismissed?.();
    }
    wasVisible.current = visible;
  }, [visible, onDismissed]);
  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismissable ? onClose : () => undefined}
      onDismiss={onDismissed}
      statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(150)} style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}>
          <RNPressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={StyleSheet.absoluteFill}
            onPress={dismissable ? onClose : undefined}
          />
        </Animated.View>
        <Animated.View
          entering={SlideInDown.springify().damping(motion.settle.damping).stiffness(motion.settle.stiffness).mass(motion.settle.mass)}
          exiting={SlideOutDown.duration(200)}
          accessibilityViewIsModal
          style={[styles.panel, { backgroundColor: colors.surface, paddingBottom: insets.bottom + space.lg }]}>
          <View style={[styles.grabber, { backgroundColor: colors.line }]} />
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  panel: {
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingTop: space.md,
    paddingHorizontal: space.xxl,
    gap: space.lg,
    alignItems: 'center',
  },
  grabber: { width: 36, height: 4, borderRadius: 2 },
});
