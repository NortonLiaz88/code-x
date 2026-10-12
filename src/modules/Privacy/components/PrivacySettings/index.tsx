import React, {useState} from 'react';
import {Alert, Share} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import DefaultButton from '../../../../components/DefaultButton';
import {useAuthProvider} from '../../../Auth/hooks/use-auth';
import {deleteMyAccount, exportMyData} from '../../service/privacy-service';
import {Buttons, Note, SectionTitle, Wrapper} from './styles';

const showError = (err: unknown) =>
  Toast.show({
    type: 'customError',
    visibilityTime: 3500,
    text1: 'Erro',
    text2: err instanceof Error ? err.message : 'Algo deu errado.',
    autoHide: true,
  });

/** Privacy policy, data export, account deletion and sign out (RNF-08). */
export const PrivacySettings: React.FC = () => {
  const {navigate} = useNavigation();
  const {logout} = useAuthProvider();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const onExport = async () => {
    setExporting(true);
    try {
      const json = await exportMyData();
      await Share.share({title: 'Meus dados do CodeX', message: json});
    } catch (err) {
      showError(err);
    } finally {
      setExporting(false);
    }
  };

  const onDelete = () =>
    Alert.alert(
      'Apagar sua conta?',
      'Isso apaga sua conta, suas respostas, seu progresso e suas conversas com o tutor. Não dá para desfazer.',
      [
        {text: 'Cancelar', style: 'cancel'},
        {
          text: 'Apagar conta',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteMyAccount();
              await logout();
            } catch (err) {
              setDeleting(false);
              showError(err);
            }
          },
        },
      ],
    );

  return (
    <Wrapper>
      <SectionTitle>Privacidade</SectionTitle>
      <Note>
        Seus dados são seus: leia como usamos, baixe uma cópia ou apague tudo.
      </Note>
      <Buttons>
        <DefaultButton
          title={'Política de privacidade'}
          type={'SECONDARY'}
          onPress={() => navigate('PrivacyPolicy')}
        />
        <DefaultButton
          title={'Baixar meus dados'}
          type={'SECONDARY'}
          loading={exporting}
          disabled={exporting}
          onPress={onExport}
        />
        <DefaultButton
          title={'Sair da conta'}
          type={'SECONDARY'}
          onPress={logout}
        />
        <DefaultButton
          title={'Apagar minha conta'}
          type={'ERROR'}
          loading={deleting}
          disabled={deleting}
          onPress={onDelete}
        />
      </Buttons>
    </Wrapper>
  );
};
