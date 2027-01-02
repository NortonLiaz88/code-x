/** In the order of the buttons. */
export const SOCIAL_PROVIDERS = ['google', 'github', 'facebook'] as const;

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

// Brand names, the same in every language.
export const PROVIDER_NAMES: Record<SocialProvider, string> = {
  google: 'Google',
  github: 'GitHub',
  facebook: 'Facebook',
};

export const isProvider = (value: unknown): value is SocialProvider =>
  SOCIAL_PROVIDERS.includes(value as SocialProvider);

/** What sign-up gets when it goes on from a provider. */
export interface SocialSignUp {
  provider: SocialProvider;
  email: string | null;
}
