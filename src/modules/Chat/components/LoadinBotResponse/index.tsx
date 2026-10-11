import React from 'react';
import {LoadingText, LoadingWrapper} from './styles';

// A fixed line instead of bouncing dots, so nothing moves on screen while
// the tutor answers.
const LoadingBotResponse: React.FC = () => (
  <LoadingWrapper accessibilityLiveRegion="polite">
    <LoadingText>O tutor está respondendo…</LoadingText>
  </LoadingWrapper>
);

export default LoadingBotResponse;
