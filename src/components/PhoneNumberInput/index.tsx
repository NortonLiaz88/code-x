import React, {forwardRef, useState} from 'react';
import {TextInput, TextInputProps} from 'react-native-paper';
import PhoneInput from 'react-phone-number-input/react-native-input';
import CountryPicker, {Country} from 'react-native-country-picker-modal';
import {View} from 'react-native-animatable';
import {useFormikContext} from 'formik';
import {LabelWrapper, MessageHelper} from './styles';
import {useAuthProvider} from '../../modules/Auth/hooks/use-auth';

// import { Container } from './styles';

interface DefaultInputProps extends TextInputProps {
  customLabel?: string;
  leftIconName?: string;
  rightIconName?: string;
  messageError?: string | undefined;
  isError: boolean;
}

const CustomInput = forwardRef(
  ({value, onChangeText, onFocus, onBlur, isError, onChange, ...rest}, ref) => {
    const [focus, setFocus] = useState(false);

    const [_, setCountry] = useState<Country>(null);
    const [selectVisible, setSelectVisible] = useState(false);

    const {countryCode, setCountryCode} = useAuthProvider();

    const onSelect = (country: Country) => {
      onChangeText(`+${country.callingCode}`);
      setCountryCode(country.cca2);
      setCountry(country);
    };

    const handleFocus = () => {
      setFocus(true);
    };

    const handleBlur = () => {
      setFocus(false);
    };

    return (
      <View>
        <View style={{position: 'absolute', zIndex: 2, top: 25, left: 16}}>
          <CountryPicker
            {...{
              countryCode,
              withFilter: true,
              withFlag: true,
              withCountryNameButton: false,
              withAlphaFilter: false,
              withCallingCode: false,
              withEmoji: true,
              onSelect,
            }}
            visible={selectVisible}
            onOpen={() => setSelectVisible(true)}
          />
        </View>

        <TextInput
          label={
            <LabelWrapper isError={isError}>
              {'     ' + 'Phone number'}
            </LabelWrapper>
          }
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          mode="outlined"
          style={{
            backgroundColor: '#121320',
            justifyContent: 'center',
            height: 62,
            position: 'relative',
          }}
          theme={{
            colors: {
              error: '#E71E42',
            },
          }}
          textColor="#ffffff"
          outlineColor="#2b2d3f"
          activeOutlineColor="#1EA0E7"
          autoCapitalize="none"
          outlineStyle={{borderRadius: 50, height: 62, borderWidth: 1}}
          contentStyle={{marginLeft: 40}}
          placeholder="+55 (011) 98888-7766"
          keyboardType="number-pad"
          // {...rest} // Passa todas as outras props para o TextInput123
        />
      </View>
    );
  },
);

const PhoneNumberInput: React.FC<DefaultInputProps> = ({
  customLabel,
  isError,
  leftIconName,
  rightIconName,
  messageError,
  onChangeText,
  value,
  ...rest
}) => {
  const {countryCode} = useAuthProvider();
  const {errors} = useFormikContext();

  const {setFieldValue, values} = useFormikContext();

  const handleChange = text => {
    setFieldValue('phoneNumber', text);
  };

  return (
    <View>
      <PhoneInput
        value={value}
        onChange={handleChange}
        defaultCountry="BR"
        textInputStyle={{
          color: '#fff',
        }}
        containerStyle={{color: '#fff'}}
        withCountryCallingCode
        international
        country={countryCode}
        inputComponent={CustomInput}
      />
      {!!errors?.phoneNumber && (
        <MessageHelper isError>{errors?.phoneNumber}</MessageHelper>
      )}
    </View>
  );
};

export default PhoneNumberInput;
