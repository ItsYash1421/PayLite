import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import { Camera, CameraApi } from 'react-native-camera-kit';
import { MainScreenProps } from '../../../app/navigation/types';
import { AppText, Button, Card, Header, Icon, Input, Pressable, Screen, useToast } from '../../../components/ui';
import { normalizeAddress, parsePayQr } from '../../../lib/qr';
import { useKeyboardShown } from '../../../lib/use-keyboard-shown';
import { radius, space, useTheme } from '../../../theme';
import { BannerArt } from '../../banners/components/BannerArt';
import { BANNER_TONES } from '../../banners/tones';
import { FeatureGate } from '../../app-config/components/FeatureGate';

const REPEAT_TOAST_MS = 2500;

type CameraAccess = 'checking' | 'allowed' | 'blocked';

function useCameraAccess(camera: React.RefObject<CameraApi | null>): CameraAccess {
  const [access, setAccess] = useState<CameraAccess>(Platform.OS === 'ios' ? 'allowed' : 'checking');
  useEffect(() => {
    const check = async (ask: boolean) => {
      if (Platform.OS === 'android') {
        const permission = PermissionsAndroid.PERMISSIONS.CAMERA;
        const granted = ask
          ? (await PermissionsAndroid.request(permission)) === PermissionsAndroid.RESULTS.GRANTED
          : await PermissionsAndroid.check(permission);
        setAccess(granted ? 'allowed' : 'blocked');
        return;
      }
      const status: boolean | number | undefined = await camera.current?.checkDeviceCameraAuthorizationStatus();
      setAccess(status === false ? 'blocked' : 'allowed');
    };
    const run = (ask: boolean) => {
      check(ask).catch(() => undefined);
    };
    const timer = setTimeout(() => run(true), 300);
    const subscription = AppState.addEventListener('change', state => state === 'active' && run(false));
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [camera]);
  return access;
}

function CameraBlocked() {
  return (
    <View style={styles.denied}>
      <BannerArt art="CAMERA" tone={BANNER_TONES.NAVY} size={72} />
      <AppText variant="label" tone="onScanner" align="center">
        Camera is off for GenzPay
      </AppText>
      <AppText variant="caption" tone="onScanner" align="center" style={styles.deniedCopy}>
        Turn it on in Settings to scan QR codes, or pay by handle below.
      </AppText>
      <Button testID="open-settings" label="Open Settings" compact onPress={() => Linking.openSettings()} />
    </View>
  );
}

function ScanContent({ navigation }: MainScreenProps<'Scan'>) {
  const { colors } = useTheme();
  const toast = useToast();
  const camera = useRef<CameraApi>(null);
  const access = useCameraAccess(camera);
  const typing = useKeyboardShown();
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
      <View style={[styles.body, typing && styles.hidden]}>
        <AppText variant="bodyStrong" tone="onScanner" align="center">
          Point your camera at a GenzPay QR
        </AppText>
        <View style={[styles.viewfinder, { borderColor: colors.accent }]}>
          {access === 'allowed' || (Platform.OS === 'ios' && access === 'blocked') ? (
            <Camera
              ref={camera}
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
                Starting the camera…
              </AppText>
            </View>
          )}
          {access === 'blocked' ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scanner }]}>
              <CameraBlocked />
            </View>
          ) : null}
        </View>
        {access === 'allowed' ? (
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
        ) : null}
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
  hidden: { opacity: 0, overflow: 'hidden', pointerEvents: 'none' },
  viewfinder: { width: 260, height: 260, borderRadius: radius.lg, borderWidth: 3, overflow: 'hidden' },
  denied: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.lg },
  deniedCopy: { opacity: 0.8 },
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

export function ScanScreen(props: MainScreenProps<'Scan'>) {
  return (
    <FeatureGate feature="SCAN_PAY" title="Scan & pay" icon="scan" message="Paying shops is switched off for a little while. Your balance is safe." onBack={props.navigation.goBack}>
      <ScanContent {...props} />
    </FeatureGate>
  );
}
