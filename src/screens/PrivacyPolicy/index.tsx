import React, {useEffect, useState} from 'react';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultButton from '../../components/DefaultButton';
import {Pulse} from '../../components/Pulse';
import {
  fetchPrivacyPolicy,
  PrivacyPolicy as Policy,
} from '../../modules/Privacy/service/privacy-service';
import {Body, Container, Footer, Heading, Paragraph, Title} from './styles';
import {useTranslation} from 'react-i18next';
import theme from '../../styles/theme';

export default function PrivacyPolicy() {
  const {goBack} = useNavigation();
  const {t} = useTranslation();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    fetchPrivacyPolicy()
      .then(setPolicy)
      .catch((err: Error) => setError(err.message));
  };

  useEffect(load, []);

  return (
    <Container>
      <RegisterHeader onGoBack={goBack} />
      <Title>{t('privacy.title')}</Title>
      <Body>
        {policy ? (
          policy.sections.map(section => (
            <React.Fragment key={section.title}>
              <Heading>{section.title}</Heading>
              <Paragraph>{section.text}</Paragraph>
            </React.Fragment>
          ))
        ) : error ? (
          <Paragraph>{error}</Paragraph>
        ) : (
          <Pulse color={theme.colors.brand} size={24} />
        )}
        {policy && (
          <Paragraph>
            {t('privacy.version', {version: policy.version})}
          </Paragraph>
        )}
      </Body>
      {error && (
        <Footer>
          <DefaultButton
            title={t('common.tryAgain')}
            type={'PRIMARY'}
            onPress={load}
          />
        </Footer>
      )}
    </Container>
  );
}
