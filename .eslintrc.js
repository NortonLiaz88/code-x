// Screens and code that MVP 1 ships, and the MVP 2 screens rebuilt so far:
// UI text there comes from src/i18n.
const I18N_UI = [
  'App.tsx',
  'src/components/**',
  'src/routes/**',
  'src/screens/{Onboarding,SignUp,Login,ForgotPassword,ResetPassword,PrivacyPolicy,Chat,ChatHistory,Account,AccountForm}/**',
  'src/modules/{Auth,Chat,SignUp,PasswordReset,Privacy}/**',
  // Account blocks for course progress ship in MVP 2.
  'src/modules/Account/{hooks,pages}/**',
  'src/modules/Account/components/{Details,Form,Header}/**',
  // MVP 2: the learning path and changing course.
  'src/screens/{Home,Courses}/**',
  'src/modules/Home/**',
  // MVP 2 lesson screens: multiple choice and code completion.
  'src/screens/{MultipleChoice,CodeCompletion,LessonUnavailable}/**',
  'src/modules/Activity/**',
];

module.exports = {
  root: true,
  extends: '@react-native',
  plugins: ['i18next'],
  rules: {
    // Warnings for now: many unused locals sit in half-built chat and audio
    // code that MVP 1 rewrites, and auto-adding hook deps can cause loops.
    // A rest sibling drops a field on purpose: {password, ...data}.
    '@typescript-eslint/no-unused-vars': [
      'warn',
      {
        argsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        ignoreRestSiblings: true,
      },
    ],
    'react-hooks/exhaustive-deps': 'warn',
  },
  overrides: [
    {
      // Text shown in JSX must go through t(); see src/i18n.
      files: I18N_UI,
      excludedFiles: ['**/styles.ts'],
      rules: {
        'i18next/no-literal-string': [
          'error',
          {
            mode: 'jsx-only',
            // Arguments to these are ids, not text.
            callees: {
              exclude: [
                't',
                'i18n(ext)?',
                'require',
                'isSectionEnabled',
                'errorOf',
                'navigate',
              ],
            },
            'jsx-attributes': {
              include: [
                'title',
                'label',
                'customLabel',
                'placeholder',
                'text',
                'accessibilityLabel',
                'accessibilityHint',
              ],
            },
          },
        ],
      },
    },
  ],
};
