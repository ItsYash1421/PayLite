import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RAISED_TAB_OVERHANG } from '../../../app/navigation/TabBar';
import { useMainNavigation } from '../../../app/navigation/use-main-navigation';
import { AppText, Avatar, Card, Icon, ListItem, PageTitle } from '../../../components/ui';
import { space, useTheme } from '../../../theme';
import { useFlags } from '../../app-config/hooks';
import { useLaunchInfo } from '../../app-update/hooks';
import { versionLabel } from '../../app-update/state';
import { useSession, useSignedInUser } from '../../auth/SessionProvider';

export function ProfileScreen() {
  const { colors, dark } = useTheme();
  const navigation = useMainNavigation();
  const user = useSignedInUser();
  const { signOut } = useSession();
  const flags = useFlags();
  const launch = useLaunchInfo();
  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'You will need your email and password to sign back in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);
  return (
    <SafeAreaView edges={['top']} style={[styles.fill, { backgroundColor: colors.bg }]}>
      <PageTitle>Profile</PageTitle>
      <View style={styles.body}>
        <Card style={styles.account}>
          <Avatar name={user.fullName} tone="brand" large />
          <View style={styles.who}>
            <AppText variant="headline" numberOfLines={1}>
              {user.fullName}
            </AppText>
            <AppText variant="caption" tone="fgMuted" numberOfLines={1}>
              {user.email}
            </AppText>
          </View>
        </Card>
        <Card padded={false}>
          {flags.REWARDS ? (
            <ListItem
              testID="profile-rewards"
              title="Rewards and coins"
              leading={<Icon name="gift" size={20} />}
              chevron
              divider
              onPress={() => navigation.navigate('Rewards', {})}
            />
          ) : null}
          <ListItem
            testID="change-pin"
            title="Change payment PIN"
            leading={<Icon name="lock" size={20} />}
            chevron
            divider
            onPress={() => navigation.navigate('ChangePin')}
          />
          <ListItem
            title="Appearance"
            subtitle={`Follows your phone · ${dark ? 'Dark' : 'Light'} now`}
            leading={<Icon name="moon" size={20} />}
            divider
          />
          <ListItem
            testID="sign-out"
            title="Sign out"
            titleTone="danger"
            leading={<Icon name="logout" tone="danger" size={20} />}
            onPress={confirmSignOut}
          />
        </Card>
        <View style={styles.spacer} />
        <AppText variant="caption" tone="fgMuted" align="center">
          {versionLabel(launch.data)} · test mode
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flex: 1, paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.lg + RAISED_TAB_OVERHANG, gap: space.lg },
  account: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  who: { flex: 1, gap: space.xxs },
  spacer: { flex: 1 },
});
