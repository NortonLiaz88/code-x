// Screens and code that MVP 1 ships, and the MVP 2 screens rebuilt so far:
// UI text there comes from src/i18n.
const I18N_UI = [
  'App.tsx',
  'src/components/**',
  'src/routes/**',
  'src/screens/{Onboarding,SignUp,Login,SocialLogin,ForgotPassword,ResetPassword,PrivacyPolicy,Chat,ChatHistory,Account,AccountForm}/**',
  'src/modules/{Auth,SocialLogin,Chat,SignUp,PasswordReset,Privacy}/**',
  'src/modules/Account/**',
  // MVP 2: the learning path and changing course.
  'src/screens/{Home,Courses}/**',
  'src/modules/Home/**',
  // MVP 2 lesson screens: multiple choice and code completion.
  'src/screens/{MultipleChoice,CodeCompletion,LessonUnavailable}/**',
  'src/modules/Activity/**',
  // MVP 2: the lesson result. Progress in Conta is under Account, above.
  'src/screens/Result/**',
  'src/modules/Result/**',
  // "Relatar um problema".
  'src/screens/ProblemReport/**',
  'src/modules/ProblemReport/**',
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
    // The phone's log is readable by other tools, and a log of a response
    // once wrote the student's record there, also in the beta build.
    'no-console': 'error',
    // One door to Firebase: it checks the build has Firebase and the
    // student's switches before every call (docs/firebase.md).
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@react-native-firebase/*'],
            message: 'Use src/services/monitoring instead.',
          },
        ],
      },
    ],
  },
  overrides: [
    {
      files: ['src/services/monitoring/**', '__tests__/monitoring*'],
      rules: {'no-restricted-imports': 'off'},
    },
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
