import { router, type Href } from 'expo-router';

/** Paths of the bottom tabs, in tab bar order. */
export const TAB_PATHS = ['/', '/categories', '/wishlist', '/cart', '/profile'] as const;
export type TabPath = (typeof TAB_PATHS)[number];

export function isTabPath(path: string): path is TabPath {
  return (TAB_PATHS as readonly string[]).includes(path);
}

/**
 * Shows a bottom tab from any screen.
 *
 * `router.navigate` pushes a second copy of the tab navigator when it runs on a screen stacked above
 * the tabs (product page, checkout, orders, …). `dismissTo` pops back to the existing tabs and focuses
 * the tab instead, and from inside the tabs it simply switches tab.
 */
export function openTab(path: TabPath) {
  router.dismissTo(path);
}

/**
 * Follows an in-app link that came from data (a notification, a message, …): tabs are opened in
 * place, any other screen is pushed. Links that are not app paths are ignored.
 */
export function openInAppLink(link: string | undefined) {
  if (!link?.startsWith('/')) return;
  const path = link.split(/[?#]/)[0];
  if (isTabPath(path)) openTab(path);
  else router.push(link as Href);
}
