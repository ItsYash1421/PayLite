import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { Button } from './Button';
import { RangeCalendar } from './RangeCalendar';
import {
  completeRange,
  DayRange,
  daysInRange,
  DraftRange,
  MAX_RANGE_DAYS,
  parseDay,
  pickableDays,
} from '../../lib/calendar';
import { radius, space, useTheme } from '../../theme';

type Props = {
  initial?: DayRange;
  applyLabel: string;
  cancelLabel: string;
  onApply: (range: DayRange) => void;
  onCancel: () => void;
};

function EndBox({ label, day, active }: { label: string; day?: string; active: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.box,
        { borderColor: active ? colors.accent : colors.line, backgroundColor: active ? colors.accentSoft : colors.surface },
      ]}>
      <AppText variant="micro" tone={active ? 'accentStrong' : 'fgMuted'}>
        {label}
      </AppText>
      <AppText variant="label" tone={day ? 'fg' : 'fgMuted'}>
        {day ? parseDay(day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a day'}
      </AppText>
    </View>
  );
}

function hint(draft: DraftRange): string {
  const range = completeRange(draft);
  if (range) {
    const days = daysInRange(range);
    return days === 1 ? 'One day picked' : `${days} days picked`;
  }
  return draft.from ? 'Now tap the last day, or the same day again' : `Tap the first day · up to ${MAX_RANGE_DAYS} days`;
}

export function DateRangePanel({ initial, applyLabel, cancelLabel, onApply, onCancel }: Props) {
  const [draft, setDraft] = useState<DraftRange>(initial ?? {});
  const [limits] = useState(() => pickableDays());
  const range = completeRange(draft);
  const choosingEnd = Boolean(draft.from && !draft.to);
  return (
    <View style={styles.root}>
      <View style={styles.ends}>
        <EndBox label="From" day={draft.from} active={!draft.from || Boolean(range)} />
        <EndBox label="To" day={draft.to} active={choosingEnd} />
      </View>
      <RangeCalendar value={draft} onChange={setDraft} limits={limits} />
      <AppText variant="caption" tone="fgMuted" align="center" accessibilityLiveRegion="polite">
        {hint(draft)}
      </AppText>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button compact variant="secondary" label={cancelLabel} onPress={onCancel} />
        </View>
        <View style={styles.action}>
          <Button
            compact
            testID="apply-dates"
            label={applyLabel}
            disabled={!range}
            onPress={() => range && onApply(range)}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', gap: space.md },
  ends: { flexDirection: 'row', gap: space.sm },
  box: { flex: 1, borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, gap: 2 },
  actions: { flexDirection: 'row', gap: space.sm },
  action: { flex: 1, flexDirection: 'row' },
});
