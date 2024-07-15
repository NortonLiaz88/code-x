import React from 'react';
import {MessageText, TextalignJustifyright, Weight} from 'iconsax-react-native';

import {Container} from './styles';
import {useNavigation} from '@react-navigation/native';
import NavIcon from '../NavIcon';

const NavBottom: React.FC = () => {
  const navigation = useNavigation();
  return (
    <Container>
      <NavIcon
        icon={<MessageText size="32" color="#868690" variant="Bold" />}
        name={'Home'}
        selected={false}
        onPress={() => navigation.navigate('Home' as never)}
      />
      <NavIcon
        icon={<Weight size="32" color="#868690" variant="Bold" />}
        name={'Chat'}
        selected={false}
        onPress={() => navigation.navigate('Chat' as never)}
      />
      <NavIcon
        icon={
          <TextalignJustifyright size="32" color="#868690" variant="Bold" />
        }
        name={'Profile'}
        selected={false}
        onPress={() => navigation.navigate('Profile' as never)}
      />
    </Container>
  );
};

export default NavBottom;
