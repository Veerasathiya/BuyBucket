import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SelectableCard } from '@/components/ui/SelectableCard';
import { Text, type ColorToken } from '@/components/ui/Text';
import type { Address, IconName } from '@/types';
import { ADDRESS_TYPE_META, formatAddressInline, formatAddressLines } from '@/utils/address';
import { formatPhone } from '@/utils/format';

function Action({
  label,
  accessibilityLabel,
  icon,
  color = 'primary',
  onPress,
}: {
  label: string;
  /** What a screen reader announces, naming the address. */
  accessibilityLabel: string;
  icon: IconName;
  color?: ColorToken;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.action}>
      <Icon name={icon} size={15} color={color} />
      <Text variant="captionMedium" color={color}>
        {label}
      </Text>
    </Pressable>
  );
}

export interface AddressCardProps {
  address: Address;
  /** Renders a radio button and makes the whole card selectable. */
  selectable?: boolean;
  selected?: boolean;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onMakeDefault?: () => void;
  /** Extra content under the address, e.g. a serviceability message. */
  footer?: ReactNode;
  /** Only the address itself (no card, no default badge), e.g. an order's address inside a section. */
  bare?: boolean;
}

/** Delivery address with type/default badges and optional edit actions. */
export function AddressCard({
  address,
  selectable,
  selected = false,
  onPress,
  onEdit,
  onDelete,
  onMakeDefault,
  footer,
  bare = false,
}: AddressCardProps) {
  const meta = ADDRESS_TYPE_META[address.type];
  const hasActions = Boolean(onEdit || onDelete || (onMakeDefault && !address.isDefault));
  /** e.g. "Aarav Sharma's home address", so each action names its address. */
  const owner = `${address.fullName}'s ${meta.label.toLowerCase()} address`;

  const content = (
    <View style={styles.content}>
      <View style={styles.titleRow}>
        <Text variant="bodySemibold" numberOfLines={1} style={styles.name}>
          {address.fullName}
        </Text>
        <Badge label={meta.label} icon={meta.icon} tone="neutral" />
        {address.isDefault && !bare ? <Badge label="Default" tone="primary" /> : null}
      </View>
      {formatAddressLines(address).map((line) => (
        <Text key={line} variant="caption" color="textSecondary">
          {line}
        </Text>
      ))}
      <Text variant="caption" color="textSecondary">
        Phone: {formatPhone(address.phone)}
      </Text>
      {footer}
      {hasActions ? (
        <View style={styles.actions}>
          {onEdit ? <Action label="Edit" accessibilityLabel={`Edit ${owner}`} icon="create-outline" onPress={onEdit} /> : null}
          {onMakeDefault && !address.isDefault ? (
            <Action
              label="Set as default"
              accessibilityLabel={`Set ${owner} as default`}
              icon="star-outline"
              onPress={onMakeDefault}
            />
          ) : null}
          {onDelete ? (
            <Action label="Remove" accessibilityLabel={`Remove ${owner}`} icon="trash-outline" color="danger" onPress={onDelete} />
          ) : null}
        </View>
      ) : null}
    </View>
  );

  if (bare) return content;

  const label = `${address.fullName}, ${formatAddressInline(address)}${address.isDefault ? ', default address' : ''}`;

  if (selectable && onPress) {
    return (
      <SelectableCard selected={selected} onPress={onPress} accessibilityLabel={label}>
        {content}
      </SelectableCard>
    );
  }
  return (
    <Card onPress={onPress} accessibilityLabel={onPress ? label : undefined}>
      {content}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  name: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginTop: 10,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 28,
  },
});
