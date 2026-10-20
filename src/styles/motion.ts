import {Easing} from 'react-native';

// Calm motion for the whole app: short, ease-out, no bounce or overshoot.
// Every animation reads these through useMotion(), so Reduce motion turns
// it into an instant change.
export const motion = {
  duration: {
    short: 150,
    medium: 200,
    // A chat message coming in, and the scroll that follows it.
    long: 400,
  },
  easing: Easing.out(Easing.cubic),
  // The chat's scroll to a new message starts gently and speeds up.
  scrollEasing: Easing.in(Easing.cubic),
  // How far something rises as it fades in.
  enterOffset: 8,
  // The only motion allowed to loop: a loading pulse, one breath every
  // 1.2 s between full and 40 % opacity.
  pulse: {
    period: 1200,
    minOpacity: 0.4,
  },
};
