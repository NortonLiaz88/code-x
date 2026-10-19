import {Easing} from 'react-native';

// Calm motion for the whole app: short, ease-out, no bounce or overshoot.
// Every animation reads these through useMotion(), so Reduce motion turns
// it into an instant change.
export const motion = {
  duration: {
    short: 150,
    medium: 200,
  },
  easing: Easing.out(Easing.cubic),
  // How far something rises as it fades in.
  enterOffset: 8,
};
