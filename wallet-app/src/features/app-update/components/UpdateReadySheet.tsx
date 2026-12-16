import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Icon, Sheet } from '../../../components/ui';
import { radius, space, useTheme } from '../../../theme';
import { restartApp } from '../native';
import { useAppUpdates } from '../hooks';

export function UpdateReadySheet() {
  const update = useAppUpdates();
  const { colors } = useTheme();
  return (
    <Sheet visible={update !== null} onClose={() => undefined} dismissable={false}>
      <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
        <Icon name="download" size={28} tone="accent" />
      </View>
      <View style={styles.copy}>
        <AppText variant="heading" align="center">
          A new version of GenzPay is ready
        </AppText>
        <AppText variant="caption" tone="fgMuted" align="center">
          {update?.message}
        </AppText>
      </View>
      <View style={styles.actions}>
        <Button testID="restart-for-update" label="Restart now" onPress={restartApp} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'center', width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  copy: { gap: space.sm, alignItems: 'center', marginVertical: space.lg },
  actions: { alignSelf: 'stretch', paddingBottom: space.lg },
});
