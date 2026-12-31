import React from 'react';
import {useWindowDimensions} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {format} from 'date-fns';
import {ptBR} from 'date-fns/locale';

import {
  Card,
  EditButton,
  EditText,
  Initial,
  ProfileImageWrapper,
  Since,
  Username,
  UsernameWrapper,
} from './styles';
import {useAccount} from '../../hooks/account';
import {t} from '../../../../i18n';
import {initialOf} from '../../../../utils/initial';

/**
 * The student's card at the top of Conta: their initial (not the tutor:
 * this card is about them), name, how long they have been here, and a way
 * to the settings.
 */
export const DetailsComponent: React.FC<{
  /** The MVP 2 card: a 48 dp button, as in the design with progress. */
  tall?: boolean;
}> = ({tall}) => {
  const {profile} = useAccount();
  const {navigate} = useNavigation();
  const {fontScale} = useWindowDimensions();

  return (
    <Card $tall={tall}>
      <ProfileImageWrapper
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Initial>{initialOf(profile?.username)}</Initial>
      </ProfileImageWrapper>
      <UsernameWrapper $fontScale={fontScale}>
        <Username numberOfLines={fontScale > 1 ? undefined : 1}>
          {profile?.username}
        </Username>
        {/* Only once the profile has loaded: a stand-in date would show
            today and then jump to the real one. */}
        {!!profile?.profile?.createdAt && (
          <Since>
            {t('account.since', {
              date: format(
                new Date(profile.profile.createdAt),
                t('account.dateFormat'),
                {locale: ptBR},
              ),
            })}
          </Since>
        )}
      </UsernameWrapper>
      <EditButton
        $tall={tall}
        accessibilityRole="button"
        accessibilityLabel={t('account.editLabel')}
        onPress={() => navigate('AccountEdit')}>
        <EditText>{t('account.edit')}</EditText>
      </EditButton>
    </Card>
  );
};
