import {describe, expect, it} from '@jest/globals';
import {isSectionEnabled, parseMvp, SECTION_MVP} from '../src/config/sections';

describe('sections', () => {
  it('shows only the chat and account in MVP 1', () => {
    const shown = (Object.keys(SECTION_MVP) as (keyof typeof SECTION_MVP)[])
      .filter(section => isSectionEnabled(section, 1))
      .sort();
    expect(shown).toEqual(['account', 'chat']);
  });

  it('opens later sections as their milestone arrives', () => {
    expect(isSectionEnabled('learningPath', 2)).toBe(true);
    expect(isSectionEnabled('schedule', 2)).toBe(false);
    expect(isSectionEnabled('store', 4)).toBe(true);
  });

  it('defaults to MVP 1 when APP_MVP is missing or invalid', () => {
    expect(parseMvp(undefined)).toBe(1);
    expect(parseMvp('')).toBe(1);
    expect(parseMvp('abc')).toBe(1);
    expect(parseMvp('0')).toBe(1);
    expect(parseMvp('3')).toBe(3);
  });
});
