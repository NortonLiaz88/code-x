import React from 'react';
import {
  StyleSheet,
  TouchableOpacityProps,
} from 'react-native';
import {Title} from './styles';
import {Touchable} from '../Touchable';
// import { Container } from './styles';

interface NavIconProps extends TouchableOpacityProps {
  icon: React.ReactNode;
  name: string;
  selected: boolean;
}

const NavIcon: React.FC<NavIconProps> = ({name, icon, selected, ...rest}) => {
  return (
    <Touchable {...rest} style={styles.button}>
      {icon}
      <Title style={selected ? styles.selected : styles.idle}>{name}</Title>
    </Touchable>
  );
};

export default NavIcon;

const styles = StyleSheet.create({
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    rowGap: 5,
  },
  selected: {
    color: '#1FA0E6',
  },
  idle: {
    color: '#868690',
  },
});
