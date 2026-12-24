import { useState } from 'react';

/**
 * Pull-to-refresh state that only shows the spinner for refreshes the user started
 * (background refetches stay silent).
 */
export function useRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };
  return { refreshing, onRefresh };
}
