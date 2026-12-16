import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import Animated, { AnimatedRef } from 'react-native-reanimated';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { Palette, space, useTheme } from '../../theme';

type Props = {
  children: React.ReactNode;
  header?: React.ReactNode;
  background?: keyof Palette;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  footer?: React.ReactNode;
  edges?: Edge[];
  padded?: boolean;
  scrollRef?: AnimatedRef<Animated.ScrollView>;
};

export function Screen({
  children,
  header,
  background = 'bg',
  scroll,
  refreshing = false,
  onRefresh,
  footer,
  edges = ['top', 'bottom'],
  padded = true,
  scrollRef,
}: Props) {
  const { colors } = useTheme();
  const content = scroll ? (
    <Animated.ScrollView
      ref={scrollRef}
      scrollEventThrottle={16}
      contentContainerStyle={[styles.scroll, padded && styles.padded]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        ) : undefined
      }>
      {children}
    </Animated.ScrollView>
  ) : (
    <View style={[styles.fill, padded && styles.padded]}>{children}</View>
  );
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: colors[background] }]}>
      {header}
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, gap: space.lg },
  padded: { paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xxl },
  footer: { paddingHorizontal: space.xxl, paddingBottom: space.lg, paddingTop: space.sm, gap: space.md },
});
