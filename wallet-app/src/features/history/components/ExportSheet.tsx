import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Button, Icon, IconName, Pressable, Sheet, useToast } from '../../../components/ui';
import { errorMessage } from '../../../lib/api-client';
import { describeRange } from '../../../lib/calendar';
import { DownloadedFile, openFile } from '../../../lib/download';
import { radius, size, space, useTheme } from '../../../theme';
import { StatementFormat } from '../api';
import { useStatementDownload } from '../hooks';
import { keyOf, PeriodChoice, periodOptions, rangeOf } from '../periods';
import { DateRangePanel } from './DateRangePanel';
import { PeriodChips } from './PeriodChips';

const FORMATS: { value: StatementFormat; title: string; detail: string; icon: IconName }[] = [
  { value: 'PDF', title: 'PDF statement', detail: 'Balances, totals and every entry, ready to read or share', icon: 'file' },
  { value: 'CSV', title: 'CSV file', detail: 'Plain rows for Excel or Google Sheets', icon: 'table' },
];

type Props = { initialChoice: PeriodChoice; onClose: () => void };

function FormatOption({
  option,
  selected,
  onSelect,
}: {
  option: (typeof FORMATS)[number];
  selected: boolean;
  onSelect: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={`format-${option.value}`}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onSelect}
      style={[styles.option, { borderColor: selected ? colors.accent : colors.line, backgroundColor: colors.surface }]}>
      <View style={[styles.disc, { backgroundColor: selected ? colors.accentSoft : colors.surface2 }]}>
        <Icon name={option.icon} tone={selected ? 'accentStrong' : 'fgMuted'} size={size.iconSmall} />
      </View>
      <View style={styles.optionCopy}>
        <AppText variant="label">{option.title}</AppText>
        <AppText variant="micro" tone="fgMuted">
          {option.detail}
        </AppText>
      </View>
      <View style={[styles.radio, { borderColor: selected ? colors.accent : colors.line }]}>
        {selected ? <View style={[styles.dot, { backgroundColor: colors.accent }]} /> : null}
      </View>
    </Pressable>
  );
}

export function ExportSheet({ initialChoice, onClose }: Props) {
  const [choice, setChoice] = useState<PeriodChoice>(initialChoice);
  const [pickingDates, setPickingDates] = useState(false);
  const [format, setFormat] = useState<StatementFormat>('PDF');
  const [shown, setShown] = useState(true);
  const downloaded = useRef<DownloadedFile | null>(null);
  const download = useStatementDownload();
  const toast = useToast();
  const range = rangeOf(choice);
  const start = () => {
    if (range) {
      download.mutate(
        { range, format },
        {
          onSuccess: file => {
            downloaded.current = file;
            setShown(false);
          },
        },
      );
    }
  };
  const dismissed = () => {
    const file = downloaded.current;
    onClose();
    if (file) {
      openFile(file).catch(() => toast('Statement saved, but no app here can open it', 'danger'));
    }
  };
  return (
    <Sheet visible={shown} onClose={() => setShown(false)} onDismissed={dismissed} dismissable={!download.isPending}>
      {pickingDates ? (
        <View style={styles.body}>
          <AppText variant="heading">Statement dates</AppText>
          <DateRangePanel
            initial={choice.kind === 'custom' ? choice.range : undefined}
            applyLabel="Use these dates"
            cancelLabel="Back"
            onCancel={() => setPickingDates(false)}
            onApply={picked => {
              setChoice({ kind: 'custom', range: picked });
              setPickingDates(false);
            }}
          />
        </View>
      ) : (
      <View style={styles.body}>
          <View style={styles.copy}>
            <AppText variant="heading">Download statement</AppText>
            <AppText variant="caption" tone="fgMuted">
              Every rupee in and out of your wallet, with opening and closing balance.
            </AppText>
          </View>
          <View style={styles.section}>
            <AppText variant="captionStrong" tone="fgMuted">
              Period
            </AppText>
            <View style={styles.bleed}>
              <PeriodChips
                options={periodOptions(choice, false)}
                value={keyOf(choice)}
                onChange={key => (key === 'custom' ? setPickingDates(true) : setChoice({ kind: 'preset', period: key }))}
                inset={space.xxl}
              />
            </View>
            {range ? (
              <AppText variant="micro" tone="fgMuted">
                {describeRange(range)}
              </AppText>
            ) : null}
          </View>
          <View style={styles.section}>
            <AppText variant="captionStrong" tone="fgMuted">
              Format
            </AppText>
            <View accessibilityRole="radiogroup" style={styles.formats}>
              {FORMATS.map(option => (
                <FormatOption
                  key={option.value}
                  option={option}
                  selected={option.value === format}
                  onSelect={() => setFormat(option.value)}
                />
              ))}
            </View>
          </View>
          {download.isError ? (
            <AppText variant="caption" tone="danger" accessibilityRole="alert">
              {errorMessage(download.error)}
            </AppText>
          ) : null}
          <Button
            testID="download-statement"
            icon="download"
            label={download.isPending ? 'Preparing…' : `Download ${format}`}
            loading={download.isPending}
            onPress={start}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignSelf: 'stretch', gap: space.lg, paddingBottom: space.sm },
  copy: { gap: space.xs },
  section: { gap: space.sm },
  bleed: { marginHorizontal: -space.xxl },
  formats: { gap: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1.5,
    borderRadius: radius.lg,
    padding: space.md,
  },
  disc: { width: size.avatar, height: size.avatar, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  optionCopy: { flex: 1, gap: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
