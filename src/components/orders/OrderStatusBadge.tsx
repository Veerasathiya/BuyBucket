import { Badge } from '@/components/ui/Badge';
import type { OrderStatus } from '@/types';
import { ORDER_STATUS_META } from '@/utils/orders';

export function OrderStatusBadge({ status, size = 'md' }: { status: OrderStatus; size?: 'sm' | 'md' }) {
  const meta = ORDER_STATUS_META[status];
  return <Badge label={meta.label} tone={meta.tone} icon={meta.icon} size={size} />;
}
