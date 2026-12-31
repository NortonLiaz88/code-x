import React, {useEffect, useState} from 'react';
import {StyleSheet, Text} from 'react-native';
import {RFValue} from 'react-native-responsive-fontsize';
import {useNavigation} from '@react-navigation/native';

import RegisterHeader from '../../components/RegisterHeader';
import DefaultButton from '../../components/DefaultButton';
import {Pulse} from '../../components/Pulse';
import {ScreenTitle} from '../../components/ScreenTitle';
import {
  fetchPrivacyPolicy,
  PrivacyPolicy as Policy,
} from '../../modules/Privacy/service/privacy-service';
import {Body, Container, Footer, Paragraph} from './styles';
import {useTranslation} from 'react-i18next';
import theme from '../../styles/theme';
import {useReadWhenReady} from '../../hooks/useScreenTitle';
import {announce} from '../../utils/screenReader';

export default function PrivacyPolicy() {
  const {goBack} = useNavigation();
  const {t} = useTranslation();
  const [policy, setPolicy] = useState<Policy | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    fetchPrivacyPolicy()
      .then(setPolicy)
      .catch((err: Error) => {
        setError(err.message);
        announce(err.message);
      });
  };

  useEffect(load, []);
  const start = useReadWhenReady<React.ComponentRef<typeof Text>>(!!policy);

  return (
    <Container>
      <RegisterHeader onGoBack={goBack} />
      <ScreenTitle style={styles.title}>{t('privacy.title')}</ScreenTitle>
      <Body>
        {policy ? (
          policy.sections.map((section, index) => (
            <React.Fragment key={section.title}>
              <Text
                ref={index ? undefined : start}
                accessibilityRole="header"
                style={styles.heading}>
                {section.title}
              </Text>
              <Paragraph>{section.text}</Paragraph>
            </React.Fragment>
          ))
        ) : error ? (
          <Paragraph>{error}</Paragraph>
        ) : (
          // Alone on the screen, so it has to be seen: 5:1, not 2.5:1.
          <Pulse color={theme.colors.primary} size={24} />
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

const styles = StyleSheet.create({
  title: {
    paddingTop: 16,
    paddingHorizontal: 24,
    paddingBottom: 8,
    fontFamily: theme.fonts.bold,
    fontSize: RFValue(26),
    lineHeight: undefined,
    color: '#212121',
  },
  heading: {
    marginTop: 16,
    marginBottom: 4,
    fontFamily: theme.fonts.bold,
    fontSize: RFValue(18),
    color: '#212121',
  },
});
