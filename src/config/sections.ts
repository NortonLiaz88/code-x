import {APP_MVP} from 'react-native-dotenv';

/** The app's main sections, one per tab, plus the blocks inside Account. */
export type Section =
  | 'learningPath'
  | 'chat'
  | 'schedule'
  | 'account'
  | 'store'
  | 'courseProgress';

/** The milestone that ships each section, from the plan to production. */
export const SECTION_MVP: Record<Section, number> = {
  chat: 1,
  account: 1,
  learningPath: 2,
  courseProgress: 2,
  schedule: 3,
  store: 4,
};

// The first store version has MVP 1 and MVP 2 (docs/mvps.md).
const DEFAULT_MVP = 2;

/**
 * The milestone this build shows. Sections from later milestones stay in the
 * code but are hidden. APP_MVP in the .env file overrides it, so a developer
 * can open the later screens.
 */
export const parseMvp = (value?: string): number => {
  const mvp = Number(value);
  return Number.isInteger(mvp) && mvp >= 1 ? mvp : DEFAULT_MVP;
};

export const CURRENT_MVP = parseMvp(APP_MVP);

export const isSectionEnabled = (
  section: Section,
  mvp: number = CURRENT_MVP,
): boolean => SECTION_MVP[section] <= mvp;

/** The tab the app opens on: the learning path, or the chat before MVP 2. */
export const HOME_TAB = isSectionEnabled('learningPath') ? 'HomeStack' : 'Chat';
