import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from './AppText';
import { Sheet } from './Sheet';
import { DayRange } from '../../lib/calendar';
import { space } from '../../theme';
import { DateRangePanel } from './DateRangePanel';

type Props = { initial?: DayRange; onClose: (range?: DayRange) => void };

export function DateRangeSheet({ initial, onClose }: Props) {
  const [shown, setShown] = useState(true);
  const chosen = useRef<DayRange | undefined>(undefined);
  return (
    <Sheet visible={shown} onClose={() => setShown(false)} onDismissed={() => onClose(chosen.current)}>
      <View style={styles.body}>
        <AppText variant="heading">Pick dates</AppText>
        <DateRangePanel
          initial={initial}
          applyLabel="Show"
          cancelLabel="Cancel"
          onCancel={() => setShown(false)}
          onApply={range => {
            chosen.current = range;
            setShown(false);
          }}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignSelf: 'stretch', gap: space.md },
});
