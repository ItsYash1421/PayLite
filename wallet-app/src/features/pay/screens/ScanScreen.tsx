import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import { Camera } from 'react-native-camera-kit';
import { MainScreenProps } from '../../../app/navigation/types';
import { AppText, Button, Card, Header, Icon, Input, Pressable, Screen, useToast } from '../../../components/ui';
import { normalizeAddress, parsePayQr } from '../../../lib/qr';
import { radius, space, useTheme } from '../../../theme';

const REPEAT_TOAST_MS = 2500;

function useCameraAllowed(): boolean | null {
  const [allowed, setAllowed] = useState<boolean | null>(Platform.OS === 'ios' ? true : null);
  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }
    PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then(result =>
      setAllowed(result === PermissionsAndroid.RESULTS.GRANTED),
    );
  }, []);
  return allowed;
}

export function ScanScreen({ navigation }: MainScreenProps<'Scan'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const allowed = useCameraAllowed();
  const [torch, setTorch] = useState(false);
  const [handle, setHandle] = useState('');
  const [handleError, setHandleError] = useState<string | null>(null);
  const handled = useRef(false);
  const lastBadScan = useRef(0);

  const onCode = useCallback(
    (value: string) => {
      if (handled.current) {
        return;
      }
      const target = parsePayQr(value);
      if (!target) {
        if (Date.now() - lastBadScan.current > REPEAT_TOAST_MS) {
          lastBadScan.current = Date.now();
          toast("That isn't a GenzPay QR", 'danger');
        }
        return;
      }
      handled.current = true;
      navigation.replace('Pay', { pa: target.address, pn: target.name ?? undefined });
    },
    [navigation, toast],
  );

  const payByHandle = () => {
    const address = normalizeAddress(handle);
    if (!address) {
      setHandleError('Enter a handle like shopname1234@genzpay');
      return;
    }
    navigation.replace('Pay', { pa: address });
  };

  return (
    <Screen background="scanner" padded={false}>
      <Header title="Scan & pay" tone="onScanner" onBack={navigation.goBack} />
      <View style={styles.body}>
        <AppText variant="bodyStrong" tone="onScanner" align="center">
          Point your camera at a GenzPay QR
        </AppText>
        <View style={[styles.viewfinder, { borderColor: colors.accent }]}>
          {allowed ? (
            <Camera
              style={StyleSheet.absoluteFill}
              scanBarcode
              allowedBarcodeTypes={['qr']}
              onReadCode={event => onCode(event.nativeEvent.codeStringValue)}
              torchMode={torch ? 'on' : 'off'}
              showFrame={false}
            />
          ) : (
            <View style={styles.denied}>
              <Icon name="scan" tone="onScanner" />
              <AppText variant="caption" tone="onScanner" align="center">
                {allowed === null ? 'Starting the camera…' : 'Allow camera access in Settings to scan, or pay by handle below.'}
              </AppText>
            </View>
          )}
        </View>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: torch }}
          onPress={() => setTorch(value => !value)}
          style={[styles.torch, { borderColor: colors.fgMuted }, torch && { backgroundColor: colors.accent }]}>
          <Icon name="flash" tone={torch ? 'onAccent' : 'onScanner'} size={18} />
          <AppText variant="captionStrong" tone={torch ? 'onAccent' : 'onScanner'}>
            Torch
          </AppText>
        </Pressable>
      </View>
      <View style={styles.bottom}>
        <Card style={styles.handle}>
          <AppText variant="label">No QR? Pay by GenzPay handle</AppText>
          <Input
            testID="handle"
            label="Handle"
            value={handle}
            onChangeText={text => {
              setHandle(text);
              setHandleError(null);
            }}
            placeholder="shopname1234@genzpay"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={payByHandle}
            error={handleError}
          />
          <Button testID="pay-handle" label="Continue" onPress={payByHandle} disabled={handle.trim().length < 3} />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl, paddingHorizontal: space.xxl },
  viewfinder: { width: 260, height: 260, borderRadius: radius.lg, borderWidth: 3, overflow: 'hidden' },
  denied: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.xl },
  torch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    paddingVertical: space.md - 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  bottom: { paddingHorizontal: space.lg, paddingBottom: space.lg },
  handle: { gap: space.md },
});
