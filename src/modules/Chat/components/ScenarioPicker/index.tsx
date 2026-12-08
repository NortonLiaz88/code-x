import React from 'react';
import {Award, Book1, Code1, Routing, Warning2} from 'iconsax-react-native';

import {t} from '../../../../i18n';
import {PICKABLE_SCENARIOS, TutorScenario} from '../../models/chat';
import {
  Choice,
  ChoiceIcon,
  ChoiceText,
  PickerTitle,
  PickerWrapper,
} from './styles';
import theme from '../../../../styles/theme';

type Pickable = (typeof PICKABLE_SCENARIOS)[number];

const ICON_COLOR = theme.colors.primary;
const ICON_SIZE = 20;

const ICONS: Record<Pickable, typeof Book1> = {
  concept: Book1,
  read_code: Code1,
  fix_error: Warning2,
  plan: Routing,
  practice: Award,
};

/** The name the student sees for a scenario, or '' for none or `general`. */
export const scenarioLabel = (scenario: TutorScenario | ''): string =>
  scenario && scenario !== 'general'
    ? t(`chat.scenario.${scenario}.label`)
    : '';

interface Props {
  onPick: (scenario: Pickable) => void;
}

/** The five things a student can come to the tutor for, in a fixed order. */
export const ScenarioPicker: React.FC<Props> = ({onPick}) => (
  <PickerWrapper accessibilityRole="menu">
    <PickerTitle accessibilityRole="header">
      {t('chat.scenario.pick')}
    </PickerTitle>
    {PICKABLE_SCENARIOS.map(scenario => {
      const Icon = ICONS[scenario];
      return (
        <Choice
          key={scenario}
          accessibilityRole="button"
          accessibilityLabel={scenarioLabel(scenario)}
          onPress={() => onPick(scenario)}>
          <ChoiceIcon>
            <Icon color={ICON_COLOR} size={ICON_SIZE} />
          </ChoiceIcon>
          <ChoiceText>{scenarioLabel(scenario)}</ChoiceText>
        </Choice>
      );
    })}
  </PickerWrapper>
);
