import { trigger } from 'react-native-haptic-feedback';

const options = { enableVibrateFallback: false, ignoreAndroidSystemSettings: false };

export const haptics = {
  tap: () => trigger('impactLight', options),
  select: () => trigger('selection', options),
  success: () => trigger('notificationSuccess', options),
  error: () => trigger('notificationError', options),
};
