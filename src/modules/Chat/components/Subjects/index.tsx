import React from 'react';
import {CardSubtile, CardTitle, CardTitleWrapper, Wrapper} from './styles';
import {TouchableOpacityProps} from 'react-native';

interface Props extends TouchableOpacityProps {
  title: string;
  icon: string;
  subtitle: string;
  type: 'SHORT' | 'LONG';
  value: string;
  color: string;
  textColor?: string;
}

export const Subject: React.FC<Props> = ({
  title,
  icon,
  type,
  subtitle,
  color,
  textColor,
  ...rest
}) => {
  return (
    <Wrapper color={color} type={type} {...rest}>
      <CardTitleWrapper>
        <CardTitle>{icon}</CardTitle>
        <CardTitle color={textColor}> {title}</CardTitle>
      </CardTitleWrapper>

      <CardSubtile color={textColor}>{subtitle}</CardSubtile>
    </Wrapper>
  );
};
