module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // Warnings for now: many unused locals sit in half-built chat and audio
    // code that MVP 1 rewrites, and auto-adding hook deps can cause loops.
    '@typescript-eslint/no-unused-vars': 'warn',
    'react-hooks/exhaustive-deps': 'warn',
  },
};
