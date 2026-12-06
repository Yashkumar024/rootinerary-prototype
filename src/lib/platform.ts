import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Apple platform styling. The iPhone app (and the web app installed to an iPhone home screen)
 * follows Apple's Human Interface Guidelines: system font, iOS tab and navigation bars, grouped
 * lists, iOS switches and haptics. Everywhere else keeps the standard Rootinerary look.
 * Add ?platform=ios to the page address to preview the iOS styling in any browser.
 */
const PREVIEW_KEY = 'rootinerary.platform';

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false; // tests and other non-browser runs
  const asked = new URLSearchParams(window.location.search).get('platform');
  if (asked) sessionStorage.setItem(PREVIEW_KEY, asked);
  const preview = sessionStorage.getItem(PREVIEW_KEY);
  if (preview) return preview === 'ios';
  if (Capacitor.getPlatform() === 'ios') return true;
  // Installed to the home screen from Safari on iPhone or iPad
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export const isIOS = detectIOS();
const isNativeIOS = Capacitor.getPlatform() === 'ios';

export function applyPlatform() {
  if (!isIOS) return;
  document.documentElement.classList.add('ios');
  if (isNativeIOS) StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
  // iOS switches give a light tap when flipped, like system toggles.
  document.addEventListener('change', (e) => {
    if ((e.target as HTMLElement).closest?.('.switch')) tapHaptic();
  });
}

/** Light tap, for selections such as saving a plant or flipping a switch. */
export function tapHaptic() {
  if (isNativeIOS) Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
}

/** Success buzz, for finishing a care task. */
export function successHaptic() {
  if (isNativeIOS) Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
}
