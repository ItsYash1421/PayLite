import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import {
  compareMonths,
  DayLimits,
  DayMark,
  DraftRange,
  isDisabled,
  markOf,
  monthGrid,
  monthOf,
  monthTitle,
  parseDay,
  pickDay,
  shiftMonth,
  WEEKDAYS,
} from '../../lib/calendar';
import { haptics } from '../../lib/haptics';
import { radius, space, useTheme } from '../../theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Pressable } from './Pressable';

type Props = {
  value: DraftRange;
  onChange: (value: DraftRange) => void;
  limits: DayLimits;
};

const CELL = 42;

function MonthArrow({ direction, disabled, onPress }: { direction: 'back' | 'chevron'; disabled: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={`month-${direction === 'back' ? 'previous' : 'next'}`}
      accessibilityRole="button"
      accessibilityLabel={direction === 'back' ? 'Previous month' : 'Next month'}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={space.sm}
      style={[styles.arrow, { borderColor: colors.line }, disabled && styles.faded]}>
      <Icon name={direction} tone="fg" size={18} />
    </Pressable>
  );
}

function DayCell({
  day,
  mark,
  disabled,
  today,
  column,
  onPress,
}: {
  day: string;
  mark: DayMark;
  disabled: boolean;
  today: boolean;
  column: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const ends = mark === 'start' || mark === 'end' || mark === 'single';
  const label = parseDay(day).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <View style={styles.cell}>
      {mark === 'inside' ? (
        <View
          style={[
            styles.band,
            column === 0 && styles.roundLeft,
            column === 6 && styles.roundRight,
            { backgroundColor: colors.accentSoft },
          ]}
        />
      ) : null}
      {mark === 'start' ? <View style={[styles.band, styles.bandRight, { backgroundColor: colors.accentSoft }]} /> : null}
      {mark === 'end' ? <View style={[styles.band, styles.bandLeft, { backgroundColor: colors.accentSoft }]} /> : null}
      <Pressable
        testID={`day-${day}`}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled, selected: mark !== 'none' }}
        disabled={disabled}
        onPress={onPress}
        style={[
          styles.day,
          ends && { backgroundColor: colors.accent },
          today && !ends && [styles.today, { borderColor: colors.accent }],
        ]}>
        <AppText
          variant={ends || today ? 'label' : 'body'}
          tone={ends ? 'onAccent' : mark === 'inside' ? 'accentStrong' : 'fg'}
          style={disabled && styles.disabled}>
          {String(parseDay(day).getDate())}
        </AppText>
      </Pressable>
    </View>
  );
}

export function RangeCalendar({ value, onChange, limits }: Props) {
  const { colors } = useTheme();
  const [month, setMonth] = useState(() => monthOf(value.to ?? value.from ?? limits.max));
  const first = monthOf(limits.min);
  const last = monthOf(limits.max);
  const pick = (day: string) => {
    haptics.select();
    onChange(pickDay(value, day));
  };
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <MonthArrow direction="back" disabled={compareMonths(month, first) <= 0} onPress={() => setMonth(shiftMonth(month, -1))} />
        <AppText variant="headline" accessibilityRole="header" accessibilityLiveRegion="polite">
          {monthTitle(month)}
        </AppText>
        <MonthArrow direction="chevron" disabled={compareMonths(month, last) >= 0} onPress={() => setMonth(shiftMonth(month, 1))} />
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map((weekday, index) => (
          <View key={index} style={styles.weekday}>
            <AppText variant="micro" tone="fgMuted">
              {weekday}
            </AppText>
          </View>
        ))}
      </View>
      <Animated.View key={`${month.year}-${month.month}`} entering={FadeIn.duration(160)} style={styles.grid}>
        {monthGrid(month).map((week, row) => (
          <View key={row} style={styles.week}>
            {week.map((day, column) =>
              day ? (
                <DayCell
                  key={day}
                  day={day}
                  mark={markOf(day, value)}
                  disabled={isDisabled(day, value, limits)}
                  today={day === limits.max}
                  column={column}
                  onPress={() => pick(day)}
                />
              ) : (
                <View key={`blank-${column}`} style={styles.cell} />
              ),
            )}
          </View>
        ))}
      </Animated.View>
      <View style={[styles.rule, { backgroundColor: colors.line }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'stretch', gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  grid: { gap: 0 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, height: CELL, alignItems: 'center', justifyContent: 'center' },
  weekday: { flex: 1, height: 24, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 3, bottom: 3, left: 0, right: 0 },
  roundLeft: { borderTopLeftRadius: CELL / 2, borderBottomLeftRadius: CELL / 2 },
  roundRight: { borderTopRightRadius: CELL / 2, borderBottomRightRadius: CELL / 2 },
  bandRight: { left: '50%' },
  bandLeft: { right: '50%' },
  day: { width: CELL - 4, height: CELL - 4, borderRadius: (CELL - 4) / 2, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
  faded: { opacity: 0.35 },
  today: { borderWidth: 1.5 },
  rule: { height: StyleSheet.hairlineWidth },
});
