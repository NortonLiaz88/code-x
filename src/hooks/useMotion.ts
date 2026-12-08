import {useEffect, useState} from 'react';
import {AccessibilityInfo} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {motion} from '../styles/motion';

const STORAGE_KEY = 'codex.motion.animations';

// The last settings read. Something that mounts later, like a new chat
// message, starts from them instead of animating while it asks again.
let systemReduced = false;
// The Animations switch in Account, saved with the profile (chatAnimation).
let animationsOff = false;
let stored: Promise<void> | null = null;
const listeners = new Set<() => void>();

const notify = () => listeners.forEach(listener => listener());

const isReduced = () => systemReduced || animationsOff;

// Read once, so motion stays off from the first screen after a restart,
// before the profile loads.
function loadStored() {
  stored ??= AsyncStorage.getItem(STORAGE_KEY)
    .then(value => {
      if (value === 'off') {
        animationsOff = true;
        notify();
      }
    })
    .catch(() => {});
  return stored;
}

/**
 * Applies the student's Animations switch from their profile. Turning it
 * off reduces motion like the system setting does; turning it on leaves
 * the system setting in charge.
 */
export function setAnimationsPreference(enabled: boolean | undefined) {
  if (typeof enabled !== 'boolean' || animationsOff === !enabled) {
    return;
  }
  animationsOff = !enabled;
  AsyncStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off').catch(() => {});
  notify();
}

/**
 * Resolves once the saved Animations switch and the system Reduce motion
 * setting have both been read, with whether motion is reduced. For things
 * that run once at start-up, before any screen has asked.
 */
export async function motionReady(): Promise<boolean> {
  await loadStored();
  try {
    systemReduced = await AccessibilityInfo.isReduceMotionEnabled();
  } catch {
    // Keep the last known setting.
  }
  return isReduced();
}

/**
 * The motion values to animate with. With the system Reduce motion setting
 * on, or the Animations switch in Account off, durations and offsets are
 * zero, so every change is instant.
 */
export function useMotion() {
  const [reduced, setReduced] = useState(isReduced);

  useEffect(() => {
    let active = true;
    const sync = () => active && setReduced(isReduced());
    listeners.add(sync);
    loadStored();
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => {
        systemReduced = enabled;
        sync();
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      enabled => {
        systemReduced = enabled;
        notify();
      },
    );
    return () => {
      active = false;
      listeners.delete(sync);
      subscription?.remove();
    };
  }, []);

  return {
    reduced,
    easing: motion.easing,
    duration: reduced ? {short: 0, medium: 0} : motion.duration,
    enterOffset: reduced ? 0 : motion.enterOffset,
    pulse: motion.pulse,
  };
}
