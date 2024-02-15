import React from 'react';
import Icon from 'react-native-vector-icons/Feather';
import {HeaderWrapper} from './styles';

interface Props {
  onGoBack: () => void;
}

export default function RegisterHeader({onGoBack}: Props) {
  return (
    <HeaderWrapper onPress={onGoBack}>
      <Icon name={'arrow-left'} size={32} color={'#212121'} />
    </HeaderWrapper>
  );
}
