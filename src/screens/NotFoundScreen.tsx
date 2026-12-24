import { EmptyState, Screen } from '@/components/ui';
import { openTab } from '@/navigation/tabs';

export default function NotFoundScreen() {
  return (
    <Screen>
      <EmptyState
        icon="compass-outline"
        title="This page doesn't exist"
        message="The link may be broken or the page may have moved."
        actionLabel="Go to home"
        onAction={() => openTab('/')}
      />
    </Screen>
  );
}
