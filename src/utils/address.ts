import type { Address, AddressType, IconName } from '@/types';

export const ADDRESS_TYPE_META: Record<AddressType, { label: string; icon: IconName }> = {
  home: { label: 'Home', icon: 'home-outline' },
  work: { label: 'Work', icon: 'briefcase-outline' },
  other: { label: 'Other', icon: 'location-outline' },
};

/** Street lines of an address, ready to render one per line. */
export function formatAddressLines(address: Address): string[] {
  const lines = [`${address.line1}, ${address.line2}`];
  const landmark = address.landmark?.trim();
  if (landmark) lines.push(/^(near|opp|opposite|behind|beside|next to)\b/i.test(landmark) ? landmark : `Near ${landmark}`);
  lines.push(`${address.city}, ${address.state} - ${address.pincode}`);
  return lines;
}

/** Single-line address for compact rows and accessibility labels. */
export function formatAddressInline(address: Address): string {
  return formatAddressLines(address).join(', ');
}
