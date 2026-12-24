const HEX = /^#[0-9a-f]{6}$/i;

const channels = (hex: string) => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));

/**
 * Blends two `#RRGGBB` colours: `amount` 0 gives `color`, 1 gives `target`.
 * Other colour formats are returned unchanged.
 */
export function mixColors(color: string, target: string, amount: number): string {
  if (!HEX.test(color) || !HEX.test(target)) return color;
  const to = channels(target);
  return `#${channels(color)
    .map((value, index) => Math.round(value + (to[index] - value) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}
