import React, {useMemo, useState} from 'react';
import {StyleSheet} from 'react-native';
import {TextInput, TextInputProps} from 'react-native-paper';
import {LabelWrapper, MessageHelper} from './styles';
import {View} from 'react-native-animatable';
import {Fade} from '../Fade';

interface DefaultInputProps extends TextInputProps {
  customLabel?: string;
  leftIconName?: string;
  rightIconName?: string;
  messageError?: string | undefined;
  value: any;
  isError: boolean;
}

const DefaultInput: React.FC<DefaultInputProps> = ({
  customLabel,
  isError,
  leftIconName,
  rightIconName,
  messageError,
  value,
  ...rest
}) => {
  const [focus, setFocus] = useState(false);

  const initialSpace = useMemo(() => {
    return !!value || focus ? '      ' : '';
  }, [value, focus]);

  return (
    <View>
      <TextInput
        mode="outlined"
        style={styles.input}
        theme={{
          colors: {
            error: '#E71E42',
          },
        }}
        outlineStyle={styles.outline}
        textColor="#212121"
        outlineColor="#60B761"
        activeOutlineColor="#60B761"
        autoCapitalize="none"
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        error={isError}
        value={value}
        label={
          customLabel && (
            <LabelWrapper isError={isError}>
              {initialSpace + customLabel}
            </LabelWrapper>
          )
        }
        left={
          leftIconName && (
            <TextInput.Icon
              icon={leftIconName}
              color={isError ? '#E71E42' : '#788292'}
              size={20}
              style={styles.leftIcon}
            />
          )
        }
        right={
          rightIconName && (
            <TextInput.Icon
              icon={rightIconName}
              color={isError ? '#E71E42' : '#788292'}
              size={20}
            />
          )
        }
        {...rest}
      />
      <Fade visible={isError && !!messageError}>
        <MessageHelper isError>{messageError}</MessageHelper>
      </Fade>
    </View>
  );
};

export default DefaultInput;

const styles = StyleSheet.create({
  input: {
    backgroundColor: '#fff',
    justifyContent: 'center',
    height: 62,
  },
  outline: {
    height: 62,
    borderBottomWidth: 2,
    borderRadius: 24,
    borderColor: '#60B761',
  },
  leftIcon: {
    top: 3,
  },
});
