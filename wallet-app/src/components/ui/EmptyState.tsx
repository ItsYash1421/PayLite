import React from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '../../theme';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { IconName } from './Icon';

type Props = {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'muted' | 'danger';
};

export function EmptyState({ icon, title, message, actionLabel, onAction, tone = 'muted' }: Props) {
  return (
    <View style={styles.box} accessibilityRole={tone === 'danger' ? 'alert' : undefined}>
      <Avatar icon={icon} tone={tone === 'danger' ? 'accent' : 'muted'} large />
      <AppText variant="headline" align="center">
        {title}
      </AppText>
      {message ? (
        <AppText variant="caption" tone="fgMuted" align="center" style={styles.message}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button label={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxxl, paddingHorizontal: space.xxl },
  message: { maxWidth: 280 },
  action: { marginTop: space.sm, alignSelf: 'stretch' },
});
