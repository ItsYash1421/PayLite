import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Logo, Pressable, Screen } from '../../../components/ui';
import { space } from '../../../theme';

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
        <Logo />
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
  intro: { gap: space.sm },
  fields: { gap: space.lg },
  switchRow: { flexDirection: 'row', justifyContent: 'center', gap: space.xs },
});
