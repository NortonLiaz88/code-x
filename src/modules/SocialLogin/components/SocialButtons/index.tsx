import React, {useEffect, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {SvgProps} from 'react-native-svg';

import FacebookMark from '../../../../assets/vectors/social/facebook.svg';
import GitHubMark from '../../../../assets/vectors/social/github.svg';
import GoogleMark from '../../../../assets/vectors/social/google.svg';
import {Pulse} from '../../../../components/Pulse';
import {Touchable} from '../../../../components/Touchable';
import {useSpokenLoading} from '../../../../hooks/useSpokenLoading';
import {ConnectionError} from '../../../../models/connection-error';
import theme from '../../../../styles/theme';
import {showToast} from '../../../../utils/toast';
import {t} from '../../../../i18n';
import {PROVIDER_NAMES, SocialProvider} from '../../providers';
import {
  fetchProviders,
  startSocialLogin,
} from '../../service/social-login-service';

const MARKS: Record<SocialProvider, React.FC<SvgProps>> = {
  google: GoogleMark,
  github: GitHubMark,
  facebook: FacebookMark,
};

// What the API answered last, so the next screen draws its buttons at once
// and nothing moves under the student's finger.
let known: SocialProvider[] = [];

/** Asks which providers are on. The first screen does it ahead of time. */
export const useSocialProviders = (): SocialProvider[] => {
  const [providers, setProviders] = useState(known);
  useEffect(() => {
    let here = true;
    fetchProviders().then(on => {
      // A failed question doesn't take away buttons that were there.
      if (on.length) {
        known = on;
        if (here) {
          setProviders(on);
        }
      }
    });
    return () => {
      here = false;
    };
  }, []);
  return providers;
};

interface ButtonProps {
  provider: SocialProvider;
  loading: boolean;
  disabled: boolean;
  onPress: () => void;
}

const SocialButton: React.FC<ButtonProps> = ({
  provider,
  loading,
  disabled,
  onPress,
}) => {
  const Mark = MARKS[provider];
  const title = t('socialLogin.continueWith', {
    provider: PROVIDER_NAMES[provider],
  });
  const press = useSpokenLoading(loading, onPress);
  return (
    <Touchable
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={t('socialLogin.opensBrowser')}
      accessibilityState={{disabled, busy: loading}}
      disabled={disabled}
      style={styles.button}
      testID={`social-${provider}`}
      onPress={press}>
      {loading ? (
        <Pulse color={theme.colors.ink} announce={false} />
      ) : (
        <>
          <Mark width={20} height={20} />
          <Text style={styles.title}>{title}</Text>
        </>
      )}
    </Touchable>
  );
};

interface Props {
  providers: SocialProvider[];
  /** The line above the buttons. */
  title?: string;
}

/** One button for each provider. Nothing at all when none is on. */
export const SocialButtons: React.FC<Props> = ({providers, title}) => {
  const [opening, setOpening] = useState<SocialProvider | null>(null);
  if (!providers.length) {
    return null;
  }

  const open = async (provider: SocialProvider) => {
    setOpening(provider);
    try {
      await startSocialLogin(provider);
    } catch (err) {
      showToast({
        type: 'error',
        title:
          err instanceof ConnectionError
            ? t('common.noConnection')
            : t('login.failedTitle'),
        message:
          err instanceof Error ? err.message : t('common.somethingWrong'),
      });
    } finally {
      setOpening(null);
    }
  };

  return (
    <View style={styles.group}>
      {!!title && <Text style={styles.caption}>{title}</Text>}
      {providers.map(provider => (
        <SocialButton
          key={provider}
          provider={provider}
          loading={opening === provider}
          disabled={opening !== null}
          onPress={() => open(provider)}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  group: {gap: theme.spacing.s, width: '100%'},
  caption: {
    ...theme.type.label,
    color: theme.colors.text,
    textAlign: 'center',
    marginTop: theme.spacing.s,
  },
  button: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.m,
    paddingHorizontal: theme.spacing.l,
    paddingVertical: theme.spacing.s,
    borderRadius: theme.radii.pill,
    borderWidth: 1.5,
    borderColor: theme.colors.lineStrong,
    backgroundColor: theme.colors.surface,
  },
  title: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    color: theme.colors.ink,
    flexShrink: 1,
  },
});
