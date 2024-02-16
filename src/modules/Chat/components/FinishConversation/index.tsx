import React from 'react';
import {Modal, View} from 'react-native';
import {BlurView} from '@react-native-community/blur';
import {ButtonWrapper, FinishWrapper, Message, Title} from './styles';
import DefaultButton from '../../../../components/DefaultButton';
import {useNavigation} from '@react-navigation/native';

interface Props {
  visible: boolean;
}

export const BlurModal = ({visible}: Props) => {
  const {navigate} = useNavigation();

  const handleFinish = () => {
    navigate('Home');
  };

  return (
    <Modal visible={visible} transparent>
      <BlurView
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          bottom: 0,
          right: 0,
          flex: 1,
        }}
        blurType="dark" // ou 'dark', 'xlight', etc.
        blurAmount={10} // Ajuste o nível de desfoque aqui
      />
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'transparent',
        }}>
        <FinishWrapper>
          <Title>Success! 🎉</Title>
          <Message>
            You successfully passed this chat bot quiz. you earned 10 points of
            this chat and you can use it later..
          </Message>

          <ButtonWrapper>
            <DefaultButton
              title="Back to Home"
              type="PRIMARY"
              onPress={handleFinish}
            />
          </ButtonWrapper>
        </FinishWrapper>
      </View>
    </Modal>
  );
};
