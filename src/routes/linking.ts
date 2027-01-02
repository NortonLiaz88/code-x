import {LinkingOptions} from '@react-navigation/native';

// codex://reset-password?token=... from the password reset email opens the
// new-password screen with the token as a param. Links only open while
// signed out, since the screen lives in the sign-in routes.
// codex://social-login?code=... comes from the browser, after Google, GitHub
// or Facebook.
export const linking: LinkingOptions<ReactNavigation.RootParamList> = {
  // Android only hands each build its own: the second is staging's.
  prefixes: ['codex://', 'codex-staging://'],
  config: {
    // Under a screen that a link opened with the app closed, so its back
    // arrow leads somewhere.
    initialRouteName: 'Onboarding',
    screens: {
      ResetPassword: 'reset-password',
      SocialLogin: 'social-login',
    },
  },
};
