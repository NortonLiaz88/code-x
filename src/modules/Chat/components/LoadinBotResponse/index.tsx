import React from 'react';
import {LoadingText, LoadingWrapper} from './styles';
import {t} from '../../../../i18n';

// A fixed line instead of bouncing dots, so nothing moves on screen while
// the tutor answers.
const LoadingBotResponse: React.FC = () => (
  <LoadingWrapper accessibilityLiveRegion="polite">
    <LoadingText>{t('chat.answering')}</LoadingText>
  </LoadingWrapper>
);

export default LoadingBotResponse;
