import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import Logi from '../Logi';
import {motionReady} from '../../hooks/useMotion';
import theme from '../../styles/theme';

/**
 * The hand-over from Android's start-up screen to the app.
 *
 * Its first frame is the start-up screen itself: Logi 144 dp tall in the
 * middle of white, as drawn by tools/icons/make_icons.py, so nothing moves
 * when the app takes over. Once the saved session is known (`ready`), Logi
 * smiles, then rises a little while the white fades away, 250 ms ease-out
 * with no bounce. With Reduce motion or the Animations switch off, it goes
 * at once.
 */

// Logi's 120-unit box holds a body 104 units tall whose middle sits 6
// units above the box's centre: these put that body 144 dp tall at the
// window's centre, where the start-up image has it.
const BODY_DP = 144;
export const SPLASH_LOGI_SIZE = (BODY_DP * 120) / 104;
const BODY_SHIFT = (6 * SPLASH_LOGI_SIZE) / 120;

// How long Logi smiles before the screen fades, and the fade itself.
export const SPLASH_SMILE_MS = 200;
export const SPLASH_FADE_MS = 250;
const RISE_DP = 12;

/**
 * Resolves once the screen draws smoothly again: two frames in a row less
 * than SMOOTH_MS apart, or after MAX_WAIT_MS at most. While the app's first
 * screen is being built, Android draws nothing for a while; an animation
 * started then would be over before anyone sees it.
 */
const SMOOTH_MS = 34;
const MAX_WAIT_MS = 1000;
export const waitForSmoothFrames = () =>
  new Promise<void>(resolve => {
    const start = Date.now();
    let last = 0;
    const tick = (now: number) => {
      if (
        (last && now - last < SMOOTH_MS) ||
        Date.now() - start > MAX_WAIT_MS
      ) {
        resolve();
        return;
      }
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

interface Props {
  /** True once the app can show its first real screen. */
  ready: boolean;
}

export const StartupSplash: React.FC<Props> = ({ready}) => {
  const [visible, setVisible] = useState(true);
  const [glad, setGlad] = useState(false);
  const fade = useSharedValue(1);
  const rise = useSharedValue(0);
  // The hand-over runs once, whatever renders after it starts.
  const started = useRef(false);

  useEffect(() => {
    if (!ready || started.current) {
      return;
    }
    started.current = true;
    // Not cancelled on clean-up: a second run of this effect returns early,
    // so cancelling the first would leave the splash up for good.
    motionReady().then(reduced => {
      if (reduced) {
        setVisible(false);
      } else {
        setGlad(true);
      }
    });
  }, [ready]);

  // The fade starts only once the smile is on screen and the app's first
  // screen has been built: until then Android draws nothing, and a fade
  // started earlier would be over before it shows.
  useEffect(() => {
    if (!glad) {
      return;
    }
    let active = true;
    waitForSmoothFrames().then(() => {
      if (!active) {
        return;
      }
      const timing = {
        duration: SPLASH_FADE_MS,
        easing: Easing.out(Easing.cubic),
      };
      rise.value = withDelay(SPLASH_SMILE_MS, withTiming(-RISE_DP, timing));
      fade.value = withDelay(
        SPLASH_SMILE_MS,
        withTiming(0, timing, finished => {
          if (finished) {
            runOnJS(setVisible)(false);
          }
        }),
      );
    });
    return () => {
      active = false;
    };
  }, [glad, fade, rise]);

  const screenStyle = useAnimatedStyle(() => ({opacity: fade.value}));
  const logiStyle = useAnimatedStyle(() => ({
    transform: [{translateY: BODY_SHIFT + rise.value}],
  }));

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      testID="startup-splash"
      // Decoration only: screen readers wait for the first screen.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents={glad ? 'none' : 'auto'}
      style={[styles.screen, screenStyle]}>
      <Animated.View style={logiStyle}>
        <Logi size={SPLASH_LOGI_SIZE} expression={glad ? 'glad' : 'calm'} />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
  },
});

export default StartupSplash;
