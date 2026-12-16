import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '../../../components/ui';
import { sanitizeRupeeInput } from '../../../lib/format';
import { space, type as typeScale, useTheme } from '../../../theme';

type Props = {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  testID?: string;
};

export function AmountField({ value, onChange, autoFocus, testID }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      <AppText variant="amount" tone="fgMuted">
        ₹
      </AppText>
      <TextInput
        testID={testID}
        accessibilityLabel="Amount in rupees"
        value={value}
        onChangeText={text => onChange(sanitizeRupeeInput(text))}
        placeholder="0"
        placeholderTextColor={colors.line}
        keyboardType="decimal-pad"
        autoFocus={autoFocus}
        selectionColor={colors.accent}
        style={[styles.input, typeScale.display, { color: colors.fg }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs + 2 },
  input: { minWidth: 60, padding: 0, textAlign: 'center' },
});
