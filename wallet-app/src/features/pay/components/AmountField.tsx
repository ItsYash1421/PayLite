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
      <View>
        <AppText
          variant="display"
          style={styles.sizer}
          accessible={false}
          importantForAccessibility="no"
        >
          {value || '0'}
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
          style={[
            StyleSheet.absoluteFill,
            styles.input,
            typeScale.display,
            { color: colors.fg },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs + 2,
  },
  sizer: { opacity: 0, minWidth: 48, paddingHorizontal: space.xs },
  input: { padding: 0, textAlign: 'center' },
});
