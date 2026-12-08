import React from 'react';
import {ArrowLeft2} from 'iconsax-react-native';
import {HeaderWrapper} from './styles';
import {t} from '../../i18n';
import theme from '../../styles/theme';

interface Props {
  onGoBack: () => void;
}

/** The back chevron of the sign-in, password and privacy screens. */
export default function RegisterHeader({onGoBack}: Props) {
  return (
    <HeaderWrapper
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
      onPress={onGoBack}>
      <ArrowLeft2 size={24} color={theme.colors.text} />
    </HeaderWrapper>
  );
}
