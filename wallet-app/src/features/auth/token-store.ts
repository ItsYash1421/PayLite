import * as Keychain from 'react-native-keychain';

const SERVICE = 'com.genzpay.session';

export type StoredSession = { token: string; expiresAt: string };

export async function readSession(): Promise<StoredSession | null> {
  const entry = await Keychain.getGenericPassword({ service: SERVICE });
  if (!entry) {
    return null;
  }
  const session = { token: entry.password, expiresAt: entry.username };
  return Date.parse(session.expiresAt) > Date.now() ? session : null;
}

export async function saveSession(session: StoredSession): Promise<void> {
  await Keychain.setGenericPassword(session.expiresAt, session.token, {
    service: SERVICE,
    accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearSession(): Promise<void> {
  await Keychain.resetGenericPassword({ service: SERVICE });
}
