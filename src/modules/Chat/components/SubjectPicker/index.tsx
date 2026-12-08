import React from 'react';

import {t} from '../../../../i18n';
import {TUTOR_SUBJECTS, TutorSubject} from '../../models/chat';
import {
  Choice,
  ChoiceText,
  PickerTitle,
  PickerWrapper,
} from '../ScenarioPicker/styles';
import {ChoiceHint, ChoiceTexts} from './styles';
import {AgentIcon} from '../../../../components/AgentIcon';

/** The name the student sees for a subject agent, or '' for none. */
export const subjectLabel = (subject: TutorSubject | ''): string =>
  subject ? t(`chat.subject.${subject}.label`) : '';

interface Props {
  onPick: (subject: TutorSubject) => void;
}

/** The tutor's subject agents, in the order a course meets them. */
export const SubjectPicker: React.FC<Props> = ({onPick}) => (
  <PickerWrapper accessibilityRole="menu">
    <PickerTitle accessibilityRole="header">
      {t('chat.subject.pick')}
    </PickerTitle>
    {TUTOR_SUBJECTS.map(subject => {
      return (
        <Choice
          key={subject}
          accessibilityRole="button"
          accessibilityLabel={subjectLabel(subject)}
          accessibilityHint={t(`chat.subject.${subject}.hint`)}
          onPress={() => onPick(subject)}>
          {/* Each agent's own shape, so it is known at a glance. */}
          <AgentIcon subject={subject} size={44} />
          <ChoiceTexts>
            <ChoiceText>{subjectLabel(subject)}</ChoiceText>
            <ChoiceHint numberOfLines={1}>
              {t(`chat.subject.${subject}.hint`)}
            </ChoiceHint>
          </ChoiceTexts>
        </Choice>
      );
    })}
  </PickerWrapper>
);

interface SuggestionProps {
  subject: TutorSubject;
  onPress: () => void;
}

/** Opens a new chat with the agent the tutor pointed to. */
export const SubjectSuggestion: React.FC<SuggestionProps> = ({
  subject,
  onPress,
}) => {
  const label = t('chat.subject.open', {subject: subjectLabel(subject)});
  return (
    <PickerWrapper>
      <Choice
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}>
        <AgentIcon subject={subject} size={36} />
        <ChoiceText>{label}</ChoiceText>
      </Choice>
    </PickerWrapper>
  );
};
