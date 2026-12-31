import {AccessibilityInfo, HostInstance} from 'react-native';

/** Says something that isn't where the screen reader's focus is. */
export const announce = (message: string) =>
  AccessibilityInfo.announceForAccessibility(message);

/**
 * Moves the screen reader's focus to a view, which it then reads. Does
 * nothing when no screen reader is on, or the view is gone.
 */
export const readFrom = (view: HostInstance | null | undefined) => {
  if (view) {
    AccessibilityInfo.sendAccessibilityEvent?.(view, 'focus');
  }
};
