import React from 'react';
import {ScrollView, StyleSheet, Text} from 'react-native';
import Markdown, {ASTNode, RenderRules} from 'react-native-markdown-display';

import {tutorMarkdown} from './markdown';
import {t} from '../../../../i18n';

const trimLastNewline = (content: string) =>
  content.endsWith('\n') ? content.slice(0, -1) : content;

// Code keeps its lines: it scrolls sideways instead of wrapping.
const codeBlock = (node: ASTNode) => (
  <ScrollView
    key={node.key}
    horizontal
    style={styles.codeBlock}
    accessibilityLabel={t('chat.codeBlock')}>
    <Text style={styles.codeText}>{trimLastNewline(node.content)}</Text>
  </ScrollView>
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

const styles = StyleSheet.create({
  codeBlock: {
    marginVertical: 8,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#263238',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 14,
    lineHeight: 20,
    color: '#ECEFF1',
  },
});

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
