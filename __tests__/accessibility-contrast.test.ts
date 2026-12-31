import {describe, expect, it} from '@jest/globals';

import {AGENT_COLORS} from '../src/components/AgentIcon';
import {codeColors} from '../src/styles/code';
import theme from '../src/styles/theme';
import {contrast, onTop} from '../tools/contrast';

// The pairs of colours the first store version really draws one on the
// other (WCAG 2.2: 1.4.3 for text, 1.4.11 for what is drawn). Change a
// token and this says which screens it breaks. The colours of each screen
// as it is drawn are checked in accessibility-screens.test.tsx.

const {colors} = theme;

type Pair = [what: string, over: string, under: string];

/** Text needs 4.5:1. */
const TEXT: Pair[] = [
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
  ['links, quick replies', colors.primary, colors.surface],
  ['links on the screen, "Limpar resposta"', colors.primary, colors.ground],
  ['the secondary button', colors.primary, colors.tint],
  ['the main button', colors.onPrimary, colors.primary],
  ['the button that deletes', colors.onPrimary, colors.danger],
  [
    'an error under a field, "Apagar minha conta"',
    colors.danger,
    colors.surface,
  ],
  ['code', codeColors.text, codeColors.card],
  ['the gap in the code', codeColors.card, codeColors.text],
];

/** Icons and lines that carry meaning need 3:1. */
const DRAWN: Pair[] = [
  ['header icons', colors.text, colors.surface],
  ['a tab that is not open, a locked lesson', colors.muted, colors.surface],
  ['the open tab', colors.primary, colors.tint],
  ['the circle of a free option', colors.muted, colors.surface],
  ['the line and mark of a chosen option', colors.primary, colors.tint],
  ['the same line, seen from outside', colors.primary, colors.surface],
  ['the same line, on the screen', colors.primary, colors.ground],
  ['steps done, next to steps to come', colors.primary, colors.line],
  ['the place of the next word', colors.muted, colors.surface],
  ['a field being typed in', colors.primary, colors.surface],
  ['a field with an error', colors.danger, colors.surface],
  ['a switch that is off', colors.muted, colors.surface],
  ['the knob of a switch that is off', '#FAFAFA', colors.muted],
  ['the knob of a switch that is on', colors.primary, colors.surface],
  ['resending a question', colors.onPrimary, colors.danger],
  ['the only sign that the policy is loading', colors.primary, colors.surface],
  ...Object.entries(AGENT_COLORS).map(
    ([agent, color]): Pair => [`the eyes of ${agent}`, '#081340', color],
  ),
];

// Below 3:1, waiting for the owner to choose a colour: the line is what
// shows where to type and where a word can be tapped. Take a pair out of
// here, and put it in DRAWN, once its token changes.
const WAITING: Pair[] = [
  ['the line around a field', colors.lineStrong, colors.surface],
  [
    'the line around a word or a line of code',
    colors.lineStrong,
    colors.ground,
  ],
];

const ratio = ([, over, under]: Pair) => contrast(over, onTop([under]));

describe('contrast', () => {
  it.each(TEXT)('%s: 4.5:1', (...pair) => {
    expect(ratio(pair)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(DRAWN)('%s: 3:1', (...pair) => {
    expect(ratio(pair)).toBeGreaterThanOrEqual(3);
  });

  it.each(WAITING)('%s: still waiting for a colour', (...pair) => {
    expect(ratio(pair)).toBeLessThan(3);
  });

  it('keeps the CodeX green off text and off anything that has to be seen', () => {
    // 2.5:1 on white: decoration, and bars whose words are beside them.
    expect(contrast(colors.brand, colors.surface)).toBeLessThan(3);
    [...TEXT, ...DRAWN].forEach(([, over]) =>
      expect(over).not.toBe(colors.brand),
    );
  });

  it('knows the two ends of the scale', () => {
    expect(contrast('#000000', 'white')).toBeCloseTo(21, 1);
    expect(contrast('#5B6687', '#5b6687')).toBe(1);
    expect(onTop(['#00000080', '#ffffff'])).toBe('#7f7f7f');
  });
});
