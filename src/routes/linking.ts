import {LinkingOptions} from '@react-navigation/native';

// codex://reset-password?token=... from the password reset email opens the
// new-password screen with the token as a param. Links only open while
// signed out, since the screen lives in the sign-in routes.
export const linking: LinkingOptions<ReactNavigation.RootParamList> = {
  // Android only hands each build its own: the second is staging's.
  prefixes: ['codex://', 'codex-staging://'],
  config: {
    screens: {
      ResetPassword: 'reset-password',
    },
  },
};
