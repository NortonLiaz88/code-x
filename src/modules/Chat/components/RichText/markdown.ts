import {MarkdownIt} from 'react-native-markdown-display';

/**
 * The Markdown the tutor is asked to use (code-x-ai prompt): bold, inline
 * code, fenced code blocks and short lists. Headings, tables, images,
 * links and HTML are switched off, so they show as the plain text the
 * model wrote instead of changing the layout.
 */
export const tutorMarkdown = MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
}).disable([
  'heading',
  'lheading',
  'table',
  'image',
  'link',
  'autolink',
  'html_inline',
  'html_block',
]);
