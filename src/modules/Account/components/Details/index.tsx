import React from 'react';
import {
  DetailsWrapper,
  Initial,
  ProfileImageWrapper,
  Since,
  Username,
  UsernameWrapper,
} from './styles';
import {useAccount} from '../../hooks/account';
import {format} from 'date-fns';
import {ptBR} from 'date-fns/locale';
import {t} from '../../../../i18n';
import {initialOf} from '../../../../utils/initial';

export interface DetailsProps {
  username: string;
  since: string;
}

export const DetailsComponent: React.FC = () => {
  const {profile} = useAccount();

  return (
    <DetailsWrapper>
      {/* The student's initial, not the tutor: this card is about them. */}
      <ProfileImageWrapper
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <Initial>{initialOf(profile?.username)}</Initial>
      </ProfileImageWrapper>
      <UsernameWrapper>
        <Username>{profile?.username}</Username>
        <Since>
          {t('account.since', {
            date: format(
              new Date(profile?.profile.createdAt ?? new Date()),
              t('account.dateFormat'),
              {locale: ptBR},
            ),
          })}
        </Since>
      </UsernameWrapper>
    </DetailsWrapper>
  );
};
