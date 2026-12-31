import {describe, expect, it} from '@jest/globals';

import {AGENT_COLORS} from '../src/components/AgentIcon';
import theme from '../src/styles/theme';
import {DECORATION, DRAWN, Pair, TEXT, WAITING} from '../tools/colour-pairs';
import {contrast, onTop} from '../tools/contrast';

// The table is in tools/colour-pairs.ts. Change a token and this says what
// it breaks. That the table is what the screens draw is checked in
// accessibility-screens.test.tsx.

const {colors} = theme;

// Jest draws neither: the shapes inside a drawing, and the knob Android
// gives a switch.
const NOT_SEEN: Pair[] = [
  ...Object.entries(AGENT_COLORS).map(
    ([agent, color]): Pair => [`the eyes of ${agent}`, '#081340', color],
  ),
  ['the knob of a switch that is off', '#FAFAFA', colors.switchOff],
  ['the knob of a switch that is on', colors.primary, colors.surface],
];

const ratio = ([, over, under]: Pair) => contrast(over, onTop([under]));

describe('contrast', () => {
  it.each(TEXT)('%s: 4.5:1', (...pair) => {
    expect(ratio(pair)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([...DRAWN, ...NOT_SEEN])('%s: 3:1', (...pair) => {
    expect(ratio(pair)).toBeGreaterThanOrEqual(3);
  });

  it.each(WAITING)('%s: still waiting for a colour', (...pair) => {
    expect(ratio(pair)).toBeLessThan(3);
  });

  it('keeps the CodeX green off text and off anything that has to be seen', () => {
    // 2.5:1 on white.
    expect(contrast(colors.brand, colors.surface)).toBeLessThan(3);
    [...TEXT, ...DRAWN].forEach(([, over]) =>
      expect(over).not.toBe(colors.brand),
    );
  });

  it('has each pair in one list only', () => {
    const drawn = [...DRAWN, ...WAITING, ...DECORATION].map(([, over, under]) =>
      `${over} on ${under}`.toLowerCase(),
    );
    expect(drawn.filter((pair, at) => drawn.indexOf(pair) !== at)).toEqual([]);
  });

  it('knows the two ends of the scale', () => {
    expect(contrast('#000000', 'white')).toBeCloseTo(21, 1);
    expect(contrast('#5B6687', '#5b6687')).toBe(1);
    expect(onTop(['#00000080', '#ffffff'])).toBe('#7f7f7f');
  });
});
