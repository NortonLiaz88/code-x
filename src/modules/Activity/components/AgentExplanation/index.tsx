import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {AgentIcon} from '../../../../components/AgentIcon';
import {Fade} from '../../../../components/Fade';
import {t} from '../../../../i18n';
import theme from '../../../../styles/theme';
import {AgentExplanation as Explanation} from '../../utils/wrong-answer';

/**
 * Why the last answer isn't right, said by the agent of the lesson's
 * topic: its shape beside a speech bubble with its name, as in the chat.
 * It fades in, or just appears with Reduce motion on.
 *
 * A screen reader finds it as one item, "Explicação do agente …" and the
 * words. The lesson hook announces the words when they arrive, so the
 * bubble is not a live region and nothing is read twice.
 */
export const AgentExplanation: React.FC<Explanation> = ({
  agent,
  agentName,
  text,
}) => (
  <Fade exit={false}>
    <View style={styles.row} testID="lesson-explanation">
      <AgentIcon subject={agent} size={44} />
      <View
        accessible
        accessibilityLabel={`${t('lesson.explanation.label', {
          agent: agentName,
        })}. ${text}`}
        style={styles.bubble}>
        <Text style={styles.name}>{agentName}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </View>
  </Fade>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.s,
  },
  // The corner next to the agent is the small one, as in the chat.
  bubble: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    borderWidth: 1,
    borderColor: theme.colors.line,
    borderRadius: theme.radii.bubble,
    borderBottomLeftRadius: theme.radii.small,
    backgroundColor: theme.colors.surface,
  },
  name: {
    ...theme.type.label,
    fontFamily: theme.fonts.extraBold,
    color: theme.colors.muted,
  },
  text: {
    ...theme.type.body,
    color: theme.colors.ink,
  },
});
