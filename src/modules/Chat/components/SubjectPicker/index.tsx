import React from 'react';
import {Book1, Hierarchy, Flash, Repeat} from 'iconsax-react-native';

import {t} from '../../../../i18n';
import {TUTOR_SUBJECTS, TutorSubject} from '../../models/chat';
import {
  Choice,
  ChoiceText,
  PickerTitle,
  PickerWrapper,
} from '../ScenarioPicker/styles';
import {ChoiceHint, ChoiceTexts} from './styles';

const ICON_COLOR = '#2e7d32';
const ICON_SIZE = 22;

const ICONS: Record<TutorSubject, typeof Book1> = {
  fundamentals: Book1,
  data_structures: Hierarchy,
  algorithms: Flash,
  recursion_dp: Repeat,
};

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
      const Icon = ICONS[subject];
      return (
        <Choice
          key={subject}
          accessibilityRole="button"
          accessibilityLabel={subjectLabel(subject)}
          accessibilityHint={t(`chat.subject.${subject}.hint`)}
          onPress={() => onPick(subject)}>
          <Icon color={ICON_COLOR} size={ICON_SIZE} />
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
  const Icon = ICONS[subject];
  const label = t('chat.subject.open', {subject: subjectLabel(subject)});
  return (
    <PickerWrapper>
      <Choice
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}>
        <Icon color={ICON_COLOR} size={ICON_SIZE} />
        <ChoiceText>{label}</ChoiceText>
      </Choice>
    </PickerWrapper>
  );
};
