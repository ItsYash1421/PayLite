import React from 'react';
import { StyleSheet } from 'react-native';
import { space } from '../../theme';
import { AppText } from './AppText';

export function PageTitle({ children }: { children: string }) {
  return (
    <AppText variant="title" accessibilityRole="header" style={styles.title}>
      {children}
    </AppText>
  );
}

const styles = StyleSheet.create({
  title: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.sm },
});
