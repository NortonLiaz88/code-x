import React from 'react';
import {
  DetailsWrapper,
  ProfileImageWrapper,
  Since,
  Username,
  UsernameWrapper,
} from './styles';
import {Image} from 'react-native';
import {widthPercentageToDP} from 'react-native-responsive-screen';
import {useAccount} from '../../hooks/account';
import {format} from 'date-fns';
import ptBR from 'date-fns/locale/pt-BR';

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
          style={{
            flex: 1,
            width: widthPercentageToDP(20),
            height: widthPercentageToDP(20),
            borderRadius: widthPercentageToDP(20),
          }}
          source={require('../../../../assets/images/account/placeholder.png')}
        />
      </ProfileImageWrapper>
      <UsernameWrapper>
        <Username>{profile?.username}</Username>
        <Since>
          Desde{' '}
          {format(
            new Date(profile?.profile.createdAt ?? new Date()),
            "dd 'de' MMMM yyyy",
            {
              locale: ptBR,
            },
          )}
        </Since>
      </UsernameWrapper>
    </DetailsWrapper>
  );
};
