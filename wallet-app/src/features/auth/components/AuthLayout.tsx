import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Pressable, Screen } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';

type Props = {
  title: string;
  message: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  switchPrompt: string;
  switchLabel: string;
  onSwitch: () => void;
};

export function AuthLayout({ title, message, children, footer, switchPrompt, switchLabel, onSwitch }: Props) {
  const { colors } = useTheme();
  return (
    <Screen
      scroll
      footer={
        <>
          {footer}
          <View style={styles.switchRow}>
            <AppText variant="caption" tone="fgMuted">
              {switchPrompt}
            </AppText>
            <Pressable accessibilityRole="link" onPress={onSwitch} hitSlop={8}>
              <AppText variant="label" tone="accentStrong">
                {switchLabel}
              </AppText>
            </Pressable>
          </View>
        </>
      }>
      <View style={styles.body}>
        <View style={styles.brand}>
          <View style={[styles.mark, { backgroundColor: colors.mark }]}>
            <AppText variant="heading" tone="onAccent">
              G
            </AppText>
          </View>
          <AppText variant="heading" tone="brand">
            GenzPay
          </AppText>
        </View>
        <View style={styles.intro}>
          <AppText variant="title" accessibilityRole="header">
            {title}
          </AppText>
          <AppText variant="body" tone="fgMuted">
            {message}
          </AppText>
        </View>
        <View style={styles.fields}>{children}</View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: space.sm, paddingTop: space.xxxl, gap: space.xxl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md - 2 },
  mark: { width: 40, height: 40, borderRadius: radius.md - 2, alignItems: 'center', justifyContent: 'center' },
  intro: { gap: space.sm },
  fields: { gap: space.lg },
  switchRow: { flexDirection: 'row', justifyContent: 'center', gap: space.xs },
});
