import {t} from '../../../../i18n';

/**
 * A tutor answer as a screen reader says it when it arrives: without the
 * Markdown marks, and with "Bloco de código" where a code sample is. The
 * student finds the code itself in the answer, and can go through it at
 * their own pace.
 */
export const spokenMarkdown = (text: string): string =>
  text
    .replace(/```[\s\S]*?(```|$)/g, ` ${t('chat.codeBlock')}. `)
    .replace(/\*\*|__|`/g, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
