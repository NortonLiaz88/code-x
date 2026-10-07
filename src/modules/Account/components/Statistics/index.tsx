import React from 'react';
import {
  ConsecutiveDaysContent,
  ConsecutiveDaysContentTitle,
  ConsecutiveDaysWrapper,
  Container,
  ItemContent,
  ItemContentSubTitle,
  ItemContentTitle,
  ItemWrapper,
  Title,
} from './styles';
import Consecutive from '../../../../assets/vectors/account/consecutive.svg';
import Fire from '../../../../assets/vectors/account/fire.svg';
import Calendar from '../../../../assets/vectors/account/calendar.svg';

import XpTotal from '../../../../assets/vectors/account/xp-total.svg';

import Gem from '../../../../assets/vectors/account/gem.svg';
import Acuracy from '../../../../assets/vectors/account/accuracy.svg';

import Time from '../../../../assets/vectors/account/time.svg';

import {useAccount} from '../../hooks/account';
import {heightPercentageToDP} from 'react-native-responsive-screen';

export const Statistics: React.FC = () => {
  const {profile} = useAccount();
  return (
    <Container
      contentContainerStyle={{
        paddingBottom: heightPercentageToDP(10),
      }}>
      <Title>Estatísticas 📊</Title>
      <ConsecutiveDaysWrapper>
        <Consecutive />
        <ConsecutiveDaysContent>
          <ConsecutiveDaysContentTitle>
            {profile?.progress.consecutiveDays} dias consecutivos
          </ConsecutiveDaysContentTitle>
          {/* <ConsecutiveDaysContentTitle>
            A sua maior quantidade de dias seguidos foi 20 dias
          </ConsecutiveDaysContentTitle> */}
        </ConsecutiveDaysContent>
      </ConsecutiveDaysWrapper>

      <ItemWrapper>
        <ItemContent>
          <Fire />
          <ConsecutiveDaysContent>
            <ItemContentTitle>{profile?.progress.exercises}</ItemContentTitle>
            <ItemContentSubTitle>Exercicios</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent>

        <ItemContent>
          <Calendar />
          <ConsecutiveDaysContent>
            <ItemContentTitle>{profile?.progress.chat}</ItemContentTitle>
            <ItemContentSubTitle>Conversas com tutor</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent>
      </ItemWrapper>

      <ItemWrapper>
        <ItemContent>
          <Gem />
          <ConsecutiveDaysContent>
            <ItemContentTitle>
              {profile?.progress.accumulatedDiamonds}
            </ItemContentTitle>
            <ItemContentSubTitle>Total Diamonds</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent>

        <ItemContent>
          <Acuracy />
          <ConsecutiveDaysContent>
            <ItemContentTitle>{profile?.progress.done}</ItemContentTitle>
            <ItemContentSubTitle>Acertos</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent>
      </ItemWrapper>

      <ItemWrapper>
        {/* <ItemContent>
          <Fire />
          <ConsecutiveDaysContent>
            <ItemContentTitle>
              {profile?.progress.accumulatedDiamonds}
            </ItemContentTitle>
            <ItemContentSubTitle>Total Diamonds</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent> */}

        <ItemContent>
          <Time />
          <ConsecutiveDaysContent>
            <ItemContentTitle>
              {profile?.progress.accumulatedTime}
            </ItemContentTitle>
            <ItemContentSubTitle>Tempo Acumulado</ItemContentSubTitle>
          </ConsecutiveDaysContent>
        </ItemContent>
      </ItemWrapper>
    </Container>
  );
};
