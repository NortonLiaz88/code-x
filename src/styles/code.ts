// How code looks everywhere in the app: the tutor's code blocks in the
// chat and the code of a lesson. Light text on a dark card, monospace.
export const codeColors = {
  card: '#263238',
  text: '#ECEFF1',
} as const;

export const codeText = {
  fontFamily: 'monospace',
  fontSize: 15,
  lineHeight: 22,
  color: codeColors.text,
} as const;
