import React from 'react';
import {HeaderTitle, HeaderWrapper} from './styles';
import Icon from 'react-native-vector-icons/Feather';
import {RFValue} from 'react-native-responsive-fontsize';
import {useNavigation} from '@react-navigation/native';
import {View} from 'react-native';
import {HOME_TAB} from '../../../../config/sections';
import {t} from '../../../../i18n';

interface Props {
  title: string;
  hasEdit?: boolean;
}

export const ProfileHeader: React.FC<Props> = ({title, hasEdit}) => {
  const {navigate} = useNavigation();

  const handleGoBack = () => {
    navigate(hasEdit ? HOME_TAB : 'AccountHome');
  };

  const handleEdit = () => {
    navigate('AccountEdit');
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
          name="settings"
          color={'#212121'}
          size={RFValue(24)}
          onPress={handleEdit}
          accessibilityRole="button"
          accessibilityLabel={t('account.editTitle')}
        />
      ) : (
        <View />
      )}
    </HeaderWrapper>
  );
};
