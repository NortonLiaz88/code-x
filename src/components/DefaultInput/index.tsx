import React, {useMemo, useState} from 'react';
import {TextInput, TextInputProps} from 'react-native-paper';
import {LabelWrapper, MessageHelper} from './styles';
import {View} from 'react-native-animatable';

// import { Container } from './styles';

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
        style={{
          backgroundColor: '#121320',
          justifyContent: 'center',
          height: 62,
        }}
        theme={{
          colors: {
            error: '#E71E42',
          },
        }}
        outlineStyle={{borderRadius: 50, height: 62, borderWidth: 1}}
        textColor="#ffffff"
        outlineColor="#2b2d3f"
        activeOutlineColor="#1EA0E7"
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
              style={{top: 3}}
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
      {isError && !!messageError && (
        <MessageHelper isError>{messageError}</MessageHelper>
      )}
    </View>
  );
};

export default DefaultInput;
