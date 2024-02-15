import React from 'react';
import {TouchableOpacityProps} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import {ButtonWrapper} from './styles';
import {LoadingHints} from '../LoadingHints';

interface Props extends TouchableOpacityProps {
  name: React.ComponentProps<typeof Icon>['name'];
  loading?: boolean;
}

export const IconButton: React.FC<Props> = ({
  name,
  loading,
  ...rest
}: Props) => {
  return (
    <ButtonWrapper {...rest}>
      {loading ? (
        <LoadingHints />
      ) : (
        <Icon name={name} size={32} color={'#fff'} />
      )}
    </ButtonWrapper>
  );
};
