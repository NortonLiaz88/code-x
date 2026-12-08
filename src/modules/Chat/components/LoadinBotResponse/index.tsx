import React from 'react';
import {LoadingText, LoadingWrapper} from './styles';
import {t} from '../../../../i18n';
import {Pulse} from '../../../../components/Pulse';
import theme from '../../../../styles/theme';

// The app's one loading pulse next to a fixed line: no bouncing dots and
// no typing effect while the tutor answers. Screen readers hear the line.
const LoadingBotResponse: React.FC = () => (
  <LoadingWrapper accessibilityLiveRegion="polite">
    <Pulse color={theme.colors.brand} size={10} announce={false} />
    <LoadingText>{t('chat.answering')}</LoadingText>
  </LoadingWrapper>
);

export default LoadingBotResponse;
