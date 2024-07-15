/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {View} from 'react-native';
import NavBottom from '../components/NavBottom';

export default function Home() {
  return (
    <View
      style={{
        backgroundColor: '#fff',
        flex: 1,
        justifyContent: 'flex-end',
        padding: 8,
      }}>
      <NavBottom />
    </View>
  );
}
