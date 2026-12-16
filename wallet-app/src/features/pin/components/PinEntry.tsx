import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon, Keypad, PinDots } from '../../../components/ui';
import { space } from '../../../theme';

type Props = {
  title: string;
  subtitle?: string;
  filled: number;
  error?: string | null;
  shakeKey?: number;
  busy?: boolean;
  locked?: boolean;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  spread?: boolean;
};

export function PinEntry({ title, subtitle, filled, error, shakeKey, busy, locked, onDigit, onDelete, spread }: Props) {
  return (
    <View style={[styles.root, spread && styles.spread]}>
      <View style={styles.top}>
        <AppText variant="heading" align="center" accessibilityRole="header">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="fgMuted" align="center" style={styles.subtitle}>
            {subtitle}
          </AppText>
        ) : null}
        <PinDots filled={filled} shakeKey={shakeKey} />
        <View style={styles.message} accessibilityLiveRegion="polite">
          {error ? (
            <View style={styles.error} accessibilityRole="alert">
              <Icon name="alert" tone="danger" size={16} />
              <AppText variant="captionStrong" tone="danger" style={styles.errorText}>
                {error}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
      <Keypad onDigit={onDigit} onDelete={onDelete} disabled={busy || locked} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.lg, alignSelf: 'stretch' },
  spread: { flex: 1, justifyContent: 'space-between' },
  top: { gap: space.md, alignItems: 'center' },
  subtitle: { maxWidth: 300 },
  message: { minHeight: 20, justifyContent: 'center' },
  error: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, maxWidth: 320 },
  errorText: { flexShrink: 1 },
});
