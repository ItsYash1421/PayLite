import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSpends } from './api';
import { SpendChoice } from './present';

export const spendKeys = {
  all: ['spends'] as const,
  choice: (choice: SpendChoice) =>
    choice.kind === 'custom'
      ? (['spends', 'custom', choice.range.from, choice.range.to] as const)
      : (['spends', choice.period] as const),
};

export function useSpends(choice: SpendChoice) {
  return useQuery({
    queryKey: spendKeys.choice(choice),
    queryFn: () => getSpends(choice),
    placeholderData: keepPreviousData,
  });
}
