import { DarkTheme, DefaultTheme, NavigationContainer, Theme } from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '../components/ui';
import { UpdateReadySheet } from '../features/app-update/components/UpdateReadySheet';
import { SessionProvider } from '../features/auth/SessionProvider';
import { createQueryClient } from '../lib/query-client';
import { fontFamily, ThemeProvider, useTheme } from '../theme';
import { linking } from './navigation/linking';
import { RootNavigator } from './navigation/RootNavigator';

function ThemedNavigation() {
  const { colors, dark } = useTheme();
  const theme = useMemo<Theme>(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.bg,
        card: colors.surface,
        text: colors.fg,
        border: colors.line,
        notification: colors.danger,
      },
      fonts: {
        regular: { fontFamily: fontFamily.regular, fontWeight: '400' },
        medium: { fontFamily: fontFamily.medium, fontWeight: '500' },
        bold: { fontFamily: fontFamily.semibold, fontWeight: '600' },
        heavy: { fontFamily: fontFamily.bold, fontWeight: '700' },
      },
    };
  }, [colors, dark]);
  return (
    <NavigationContainer theme={theme} linking={linking}>
      <ToastProvider>
        <RootNavigator />
        <UpdateReadySheet />
      </ToastProvider>
    </NavigationContainer>
  );
}

export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <ThemedNavigation />
          </SessionProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
