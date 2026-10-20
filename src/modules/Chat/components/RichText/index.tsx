import React from 'react';
import {StyleSheet, View} from 'react-native';
import Markdown, {ASTNode, RenderRules} from 'react-native-markdown-display';

import {tutorMarkdown} from './markdown';
import {CodeBlock} from '../CodeBlock';

const trimLastNewline = (content: string) =>
  content.endsWith('\n') ? content.slice(0, -1) : content;

// The library gives every node a new random key each time the text
// changes, so each streamed sentence mounted the code blocks again: their
// fade played again and an open sheet closed. Keys by position instead;
// a reply only grows at its end. Code blocks sit right in the body.
const codeBlock = (node: ASTNode) => (
  <CodeBlock
    key={`code-${node.index}`}
    code={trimLastNewline(node.content)}
    language={(node as ASTNode & {sourceInfo?: string}).sourceInfo}
  />
);

const rules: RenderRules = {
  body: (_node, children, _parent, styles) => (
    <View key="body" style={styles._VIEW_SAFE_body}>
      {children}
    </View>
  ),
  fence: codeBlock,
  code_block: codeBlock,
};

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
    fontFamily: 'Nunito-Regular',
    fontSize: 16,
    lineHeight: 22,
    color: '#212121',
  },
  strong: {fontFamily: 'Nunito-Bold', fontWeight: 'normal'},
  code_inline: {
    fontFamily: 'monospace',
    backgroundColor: '#E0E0E0',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  paragraph: {marginTop: 0, marginBottom: 8},
  bullet_list: {marginBottom: 8},
  ordered_list: {marginBottom: 8},
});
