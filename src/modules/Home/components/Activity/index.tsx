import React from 'react';
import {View, StyleSheet, TouchableOpacity} from 'react-native';
import SvgBackground from '../../../../assets/vectors/buttons/check.svg';
import CheckIcon from '../../../../assets/vectors/buttons/check-icon.svg';

import SvgTodoBackground from '../../../../assets/vectors/buttons/enabled.svg';
import TodoIcon from '../../../../assets/vectors/buttons/todo.svg';

import SvgLockBackground from '../../../../assets/vectors/buttons/disabled.svg';
import LockIcon from '../../../../assets/vectors/buttons/lock.svg';

export const CheckButton = () => {
  return (
    <TouchableOpacity style={styles.buttonContainer}>
      <View style={styles.svgBackground}>
        <SvgBackground width="100%" height="100%" />
      </View>
      <CheckIcon />
    </TouchableOpacity>
  );
};

export const TodoButton = () => {
  return (
    <TouchableOpacity style={styles.buttonContainer}>
      <View style={styles.svgBackground}>
        <SvgTodoBackground width="100%" height="100%" />
      </View>
      <TodoIcon />
    </TouchableOpacity>
  );
};

export const LockButton = () => {
  return (
    <TouchableOpacity style={styles.buttonContainer}>
      <View style={styles.svgBackground}>
        <SvgLockBackground width="100%" height="100%" />
      </View>
      <LockIcon />
    </TouchableOpacity>
  );
};
const styles = StyleSheet.create({
  buttonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 120,
    height: 120,
  },
  svgBackground: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
});

export default CheckButton;
