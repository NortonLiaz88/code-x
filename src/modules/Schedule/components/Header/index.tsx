import React from 'react';
import {HeaderTitle, HeaderWrapper} from './styles';
import Icon from 'react-native-vector-icons/Feather';
import {RFValue} from 'react-native-responsive-fontsize';
import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';

interface Props {
  title: string;
  hasEdit?: boolean;
}

export const ScheduleHeader: React.FC<Props> = ({title, hasEdit}) => {
  const {navigate} = useNavigation();

  const handleGoBack = () => {
    navigate(hasEdit ? 'Home' : 'ScheduleHome');
  };

  const handleEdit = () => {
    navigate('ScheduleEdit');
  };
  return (
    <HeaderWrapper>
      <Icon
        name="arrow-left"
        color={'#212121'}
        size={RFValue(24)}
        onPress={handleGoBack}
      />
      <HeaderTitle>{title}</HeaderTitle>
      {hasEdit ? (
        <Icon
          name="plus-circle"
          color={'#212121'}
          size={RFValue(24)}
          onPress={handleEdit}
        />
      ) : (
        <View />
      )}
    </HeaderWrapper>
  );
};
