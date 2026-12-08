import React from 'react';
import {LogoImageWrapper, Title, Wrapper} from './styles';
import Logi from '../../../../components/Logi';
import {t} from '../../../../i18n';

export const Header: React.FC = () => {
  return (
    <Wrapper>
      <Title>Lição completa</Title>
      <LogoImageWrapper>
        <Logi
          size={200}
          expression="glad"
          accessibilityLabel={t('logi.gladLabel')}
        />
      </LogoImageWrapper>
    </Wrapper>
  );
};
