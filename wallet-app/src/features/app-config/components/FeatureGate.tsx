import React from 'react';
import { EmptyState, Header, IconName, Screen } from '../../../components/ui';
import { useFlags } from '../hooks';
import { FeatureKey } from '../types';

type Props = {
  feature: FeatureKey;
  title: string;
  icon: IconName;
  message: string;
  onBack: () => void;
  children: React.ReactNode;
};

export function FeatureGate({ feature, title, icon, message, onBack, children }: Props) {
  const flags = useFlags();
  if (flags[feature]) {
    return <>{children}</>;
  }
  return (
    <Screen header={<Header title={title} onBack={onBack} />}>
      <EmptyState icon={icon} title={`${title} is paused`} message={message} actionLabel="Go back" onAction={onBack} />
    </Screen>
  );
}
