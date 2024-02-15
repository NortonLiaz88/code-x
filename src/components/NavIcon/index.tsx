import React from 'react';
import {TouchableOpacity, TouchableOpacityProps} from 'react-native';
import {Title} from './styles';
// import { Container } from './styles';

interface NavIconProps extends TouchableOpacityProps {
  icon: React.ReactNode;
  name: string;
  selected: boolean;
}

const NavIcon: React.FC<NavIconProps> = ({name, icon, selected, ...rest}) => {
  return (
    <TouchableOpacity
      {...rest}
      style={{justifyContent: 'center', alignItems: 'center', rowGap: 5}}>
      {icon}
      <Title style={{color: selected ? '#1FA0E6' : '#868690'}}>{name}</Title>
    </TouchableOpacity>
  );
};

export default NavIcon;
