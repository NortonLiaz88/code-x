import React from 'react';
import {
  DetailsWrapper,
  ProfileImageWrapper,
  Since,
  Username,
  UsernameWrapper,
} from './styles';
import {Image, StyleSheet} from 'react-native';
import {widthPercentageToDP} from 'react-native-responsive-screen';
import {useAccount} from '../../hooks/account';
import {format} from 'date-fns';
import {ptBR} from 'date-fns/locale';
import {t} from '../../../../i18n';

export interface DetailsProps {
  username: string;
  since: string;
}

export const DetailsComponent: React.FC = () => {
  const {profile} = useAccount();

  return (
    <DetailsWrapper>
      <ProfileImageWrapper>
        <Image
          style={styles.photo}
          source={require('../../../../assets/images/account/placeholder.png')}
        />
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

const styles = StyleSheet.create({
  photo: {
    flex: 1,
    width: widthPercentageToDP(20),
    height: widthPercentageToDP(20),
    borderRadius: widthPercentageToDP(20),
  },
});
