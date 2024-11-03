import {useContext} from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import WordContext from './WordContext';
import {colors} from './colors';
import {useTheme} from '../../../../../hooks/use-theme';

export interface WordProps {
  containerStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export default function Word({containerStyle, textStyle}: WordProps) {
  const {currentTheme} = useTheme();
  const styles = StyleSheet.create({
    container: {
      marginTop: 0,
      backgroundColor: colors.blue,
      borderColor: colors.border,
      borderWidth: 2,
      borderRadius: 62,
      justifyContent: 'center',
      paddingHorizontal: 10,
    },
    text: {
      fontSize: 16,
      color: currentTheme.colors.text,
    },
  });

  const {wordHeight, text, wordGap} = useContext(WordContext);

  return (
    <View
      key={`${text}-v-${new Date().getTime()}`}
      style={[
        {height: wordHeight, margin: wordGap, marginBottom: wordGap * 2},
        styles.container,
        containerStyle,
      ]}>
      <Text
        key={`${text}-t`}
        style={[styles.text, textStyle]}
        allowFontScaling={false}
        numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
}
