import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet} from 'react-native';
import Animated, {
  Easing,
  SharedValue,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import Logi from '../Logi';
import {AgentIcon} from '../AgentIcon';
import {motionReady} from '../../hooks/useMotion';
import {TUTOR_SUBJECTS, TutorSubject} from '../../modules/Chat/models/chat';
import theme from '../../styles/theme';

/**
 * The hand-over from Android's start-up screen to the app.
 *
 * Its first frame is the start-up screen itself: Logi 144 dp tall in the
 * middle of white, as drawn by tools/icons/make_icons.py, so nothing moves
 * when the app takes over. Then, while the app loads, a soft green circle
 * grows behind Logi and the four topic agents appear around it one after
 * another, in course order. Once the saved session is known (`ready`) and
 * the agents are all there, Logi smiles, and everything rises a little
 * while the white fades away.
 *
 * Every step is 250 ms ease-out with no bounce, nothing loops or flashes,
 * and with Reduce motion or the Animations switch off none of it plays:
 * the app shows at once when ready.
 */

// Logi's 120-unit box holds a body 104 units tall whose middle sits 6
// units above the box's centre: these put that body 144 dp tall at the
// window's centre, where the start-up image has it.
const BODY_DP = 144;
export const SPLASH_LOGI_SIZE = (BODY_DP * 120) / 104;
const BODY_SHIFT = (6 * SPLASH_LOGI_SIZE) / 120;

export const SPLASH_STEP_MS = 250;
/** Between one agent appearing and the next. */
export const SPLASH_STAGGER_MS = 90;
/** The circle starts first; the first agent follows after this. */
const AGENTS_AFTER_MS = 120;
/** How long Logi smiles before the screen fades. */
export const SPLASH_SMILE_MS = 200;
/** The final fade, the same length as every other step. */
export const SPLASH_FADE_MS = SPLASH_STEP_MS;
const RISE_DP = 12;

const HALO_DP = 236;
const AGENT_DP = 44;
// The agents sit on the circle's edge, on the diagonals, clear of Logi.
const AGENT_OFFSET = 84;
const GROUP_DP = 2 * (AGENT_OFFSET + AGENT_DP);
const AGENT_PLACES: Record<TutorSubject, {x: number; y: number}> = {
  fundamentals: {x: -AGENT_OFFSET, y: -AGENT_OFFSET},
  data_structures: {x: AGENT_OFFSET, y: -AGENT_OFFSET},
  algorithms: {x: AGENT_OFFSET, y: AGENT_OFFSET},
  recursion_dp: {x: -AGENT_OFFSET, y: AGENT_OFFSET},
};

const step = () => ({
  duration: SPLASH_STEP_MS,
  easing: Easing.out(Easing.cubic),
});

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

/** One agent: fades in and grows from 85 % to full size, in place. */
const Agent: React.FC<{subject: TutorSubject; shown: SharedValue<number>}> = ({
  subject,
  shown,
}) => {
  const place = AGENT_PLACES[subject];
  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [
      {translateX: place.x},
      {translateY: place.y},
      {scale: 0.85 + 0.15 * shown.value},
    ],
  }));
  return (
    <Animated.View style={[styles.agent, style]} testID={`splash-${subject}`}>
      <AgentIcon subject={subject} size={AGENT_DP} />
    </Animated.View>
  );
};

interface Props {
  /** True once the app can show its first real screen. */
  ready: boolean;
}

export const StartupSplash: React.FC<Props> = ({ready}) => {
  const [visible, setVisible] = useState(true);
  const [glad, setGlad] = useState(false);
  // null until the motion settings are read.
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [introDone, setIntroDone] = useState(false);

  const fade = useSharedValue(1);
  const rise = useSharedValue(0);
  const halo = useSharedValue(0);
  const fundamentals = useSharedValue(0);
  const dataStructures = useSharedValue(0);
  const algorithms = useSharedValue(0);
  const recursion = useSharedValue(0);
  const agents: Record<TutorSubject, SharedValue<number>> = {
    fundamentals,
    data_structures: dataStructures,
    algorithms,
    recursion_dp: recursion,
  };

  // Each part runs once, whatever renders or effect re-runs come after.
  // Nothing is cancelled on clean-up: a second run returns early, so
  // cancelling the first would leave the splash up for good.
  const introStarted = useRef(false);
  const handedOver = useRef(false);

  // The intro plays while the app loads.
  useEffect(() => {
    if (introStarted.current) {
      return;
    }
    introStarted.current = true;
    motionReady().then(isReduced => {
      setReduced(isReduced);
      if (isReduced) {
        setIntroDone(true);
        return;
      }
      waitForSmoothFrames().then(() => {
        halo.value = withTiming(1, step());
        TUTOR_SUBJECTS.forEach((subject, index) => {
          const last = index === TUTOR_SUBJECTS.length - 1;
          agents[subject].value = withDelay(
            AGENTS_AFTER_MS + index * SPLASH_STAGGER_MS,
            withTiming(1, step(), finished => {
              if (finished && last) {
                runOnJS(setIntroDone)(true);
              }
            }),
          );
        });
      });
    });
    // Shared values keep their identity; this runs on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once the app is ready and the agents are all there, hand over.
  useEffect(() => {
    if (!ready || !introDone || reduced === null || handedOver.current) {
      return;
    }
    handedOver.current = true;
    if (reduced) {
      setVisible(false);
    } else {
      setGlad(true);
    }
  }, [ready, introDone, reduced]);

  // The fade starts once the smile is on screen and frames come smoothly.
  useEffect(() => {
    if (!glad) {
      return;
    }
    let active = true;
    waitForSmoothFrames().then(() => {
      if (!active) {
        return;
      }
      rise.value = withDelay(SPLASH_SMILE_MS, withTiming(-RISE_DP, step()));
      fade.value = withDelay(
        SPLASH_SMILE_MS,
        withTiming(0, step(), finished => {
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
  const groupStyle = useAnimatedStyle(() => ({
    transform: [{translateY: rise.value}],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: halo.value,
    transform: [{scale: 0.8 + 0.2 * halo.value}],
  }));
  const logiStyle = useAnimatedStyle(() => ({
    transform: [{translateY: BODY_SHIFT}],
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
      <Animated.View style={[styles.group, groupStyle]}>
        <Animated.View style={[styles.halo, haloStyle]} />
        {TUTOR_SUBJECTS.map(subject => (
          <Agent key={subject} subject={subject} shown={agents[subject]} />
        ))}
        <Animated.View style={logiStyle}>
          <Logi size={SPLASH_LOGI_SIZE} expression={glad ? 'glad' : 'calm'} />
        </Animated.View>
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
  // Big enough to hold the agents, centred on the window; the circle and
  // the agents are placed from its centre.
  group: {
    width: GROUP_DP,
    height: GROUP_DP,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: HALO_DP,
    height: HALO_DP,
    borderRadius: HALO_DP / 2,
    backgroundColor: theme.colors.tint,
  },
  agent: {
    position: 'absolute',
  },
});

export default StartupSplash;
