import React from 'react';
import {StyleSheet} from 'react-native';
import Markdown, {ASTNode, RenderRules} from 'react-native-markdown-display';

import {tutorMarkdown} from './markdown';
import {CodeBlock} from '../CodeBlock';
import theme from '../../../../styles/theme';

const trimLastNewline = (content: string) =>
  content.endsWith('\n') ? content.slice(0, -1) : content;

const codeBlock = (node: ASTNode) => (
  <CodeBlock
    key={node.key}
    code={trimLastNewline(node.content)}
    language={(node as ASTNode & {sourceInfo?: string}).sourceInfo}
  />
);

const rules: RenderRules = {fence: codeBlock, code_block: codeBlock};

interface Props {
  text: string;
}

export const RichText: React.FC<Props> = ({text}) => (
  <Markdown markdownit={tutorMarkdown} rules={rules} style={markdownStyles}>
    {text}
  </Markdown>
);

const markdownStyles = StyleSheet.create({
  body: {
    fontFamily: theme.fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: theme.colors.ink,
  },
  strong: {fontFamily: theme.fonts.bold, fontWeight: 'normal'},
  code_inline: {
    fontFamily: 'monospace',
    backgroundColor: theme.colors.disabled,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  paragraph: {marginTop: 0, marginBottom: 8},
  bullet_list: {marginBottom: 8},
  ordered_list: {marginBottom: 8},
});
