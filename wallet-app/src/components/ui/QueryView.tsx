import { UseQueryResult } from '@tanstack/react-query';
import React from 'react';
import { errorMessage } from '../../lib/api-client';
import { EmptyState } from './EmptyState';
import { SkeletonRows } from './Skeleton';

type Props<T> = {
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: React.ReactNode;
  loading?: React.ReactNode;
};

export function QueryView<T>({ query, children, isEmpty, empty, loading }: Props<T>) {
  if (query.isPending) {
    return <>{loading ?? <SkeletonRows />}</>;
  }
  if (query.isError) {
    return (
      <EmptyState
        icon="alert"
        tone="danger"
        title="Couldn't load this"
        message={errorMessage(query.error)}
        actionLabel="Try again"
        onAction={() => query.refetch()}
      />
    );
  }
  if (isEmpty?.(query.data) && empty) {
    return <>{empty}</>;
  }
  return <>{children(query.data)}</>;
}
