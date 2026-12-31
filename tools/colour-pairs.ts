import {codeColors} from '../src/styles/code';
import theme from '../src/styles/theme';

// The pairs of colours the first store version draws one on the other, for
// the accessibility tests. accessibility-contrast.test.ts checks each ratio
// (WCAG 2.2: 1.4.3 for text, 1.4.11 for what is drawn), and
// accessibility-screens.test.tsx compares this table with what the screens
// really draw: a colour that isn't here, or a pair nothing draws any more,
// fails there.

const {colors} = theme;

export type Pair = [what: string, over: string, under: string];

/** Text needs 4.5:1. */
export const TEXT: Pair[] = [
  ['headings on a card', colors.ink, colors.surface],
  ['headings on the screen', colors.ink, colors.ground],
  ['a chosen option, a right answer', colors.ink, colors.tint],
  ['inline code in an answer', colors.ink, colors.disabled],
  ['body text on a card', colors.text, colors.surface],
  ['body text on the screen', colors.text, colors.ground],
  ['the current lesson, "Linha movida"', colors.text, colors.tint],
  ['captions on a card', colors.muted, colors.surface],
  ['captions on the screen, field hints', colors.muted, colors.ground],
  ['the hint of a chosen course', colors.muted, colors.tint],
  ['a button that is off', colors.muted, colors.disabled],
  ['links, the open tab', colors.primary, colors.surface],
  ['links on the screen, "Limpar resposta"', colors.primary, colors.ground],
  ['the secondary button', colors.primary, colors.tint],
  ['the main button', colors.onPrimary, colors.primary],
  ['the button that deletes', colors.onPrimary, colors.danger],
  ['an error under a field', colors.danger, colors.surface],
  ['code', codeColors.text, codeColors.card],
  ['the gap in the code', codeColors.card, codeColors.text],
  ['the buttons over code in the chat', codeColors.text, '#1C262B'],
  ['the language of code in the chat', '#CFD8DC', '#1C262B'],
  ['the privacy policy, resetting a password', '#212121', colors.surface],
  ['"Sem conexão" in the chat', '#2C2C2E', '#F2F2F7'],
  ['the BETA tag', '#7A4F00', '#FFF3D6'],
];

/** Icons, lines and shapes that carry meaning need 3:1. */
export const DRAWN: Pair[] = [
  ['header icons', colors.text, colors.surface],
  ['the icon of a message in a lesson', colors.text, colors.ground],
  ['a tab that is not open, a free option', colors.muted, colors.surface],
  ['the password eye, the place of the next word', colors.muted, colors.ground],
  ['a send button that is off', colors.muted, colors.disabled],
  ['the open tab, a chosen option', colors.primary, colors.tint],
  [
    'a field being typed in, a switch that is on',
    colors.primary,
    colors.surface,
  ],
  ['a chosen option on the screen', colors.primary, colors.ground],
  ['a field with an error', colors.danger, colors.surface],
  ['a switch that is off', colors.switchOff, colors.surface],
  ['sending, going to the newest message', colors.onPrimary, colors.primary],
  ['resending a question', colors.onPrimary, colors.danger],
  ['the icons over code in the chat', codeColors.text, '#1C262B'],
];

/**
 * Below 3:1, waiting for the owner to choose a colour: these lines show
 * where to type and where to tap. When their token changes, move them to
 * DRAWN.
 */
export const WAITING: Pair[] = [
  ['the line around a field, an option', colors.lineStrong, colors.surface],
  ['the line around a word, a line of code', colors.lineStrong, colors.ground],
  ['the screen in a chosen option', colors.lineStrong, colors.tint],
];

/** Nothing is lost without seeing these: words beside them say the same. */
export const DECORATION: Pair[] = [
  ['the thin line of a card', colors.line, colors.surface],
  ['the same line on the screen, steps to come', colors.line, colors.ground],
  ['the line of the current lesson', colors.tintBorder, colors.surface],
  ["the line of the student's messages", colors.tintBorder, colors.ground],
  ['the line of a quick reply', '#A5D6A7', colors.ground],
  ['the line of inline code', '#CCCCCC', colors.surface],
  ['how far the course is', colors.brand, colors.line],
  ['the path between lessons', colors.brand, colors.surface],
  ['the same path in the current lesson', colors.brand, colors.tint],
  ['the dot beside "Carregando"', colors.brand, colors.ground],
  ['the handle of the code sheet', '#BDBDBD', colors.surface],
];
