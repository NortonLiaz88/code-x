import React, {useState} from 'react';
import {Alert, Share} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import DefaultButton from '../../../../components/DefaultButton';
import {useAuthProvider} from '../../../Auth/hooks/use-auth';
import {deleteMyAccount, exportMyData} from '../../service/privacy-service';
import {Buttons, Note, SectionTitle, Wrapper} from './styles';
import {t} from '../../../../i18n';

const showError = (err: unknown) =>
  Toast.show({
    type: 'customError',
    visibilityTime: 3500,
    text1: t('common.error'),
    text2: err instanceof Error ? err.message : t('common.somethingWrong'),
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
      await Share.share({title: t('privacy.exportTitle'), message: json});
    } catch (err) {
      showError(err);
    } finally {
      setExporting(false);
    }
  };

  const onDelete = () =>
    Alert.alert(t('privacy.deleteTitle'), t('privacy.deleteMessage'), [
      {text: t('common.cancel'), style: 'cancel'},
      {
        text: t('privacy.deleteConfirm'),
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
    ]);

  return (
    <Wrapper>
      <SectionTitle>{t('privacy.section')}</SectionTitle>
      <Note>{t('privacy.note')}</Note>
      <Buttons>
        <DefaultButton
          title={t('privacy.policy')}
          type={'SECONDARY'}
          onPress={() => navigate('PrivacyPolicy')}
        />
        <DefaultButton
          title={t('privacy.export')}
          type={'SECONDARY'}
          loading={exporting}
          disabled={exporting}
          onPress={onExport}
        />
        <DefaultButton
          title={t('privacy.signOut')}
          type={'SECONDARY'}
          onPress={logout}
        />
        <DefaultButton
          title={t('privacy.delete')}
          type={'ERROR'}
          loading={deleting}
          disabled={deleting}
          onPress={onDelete}
        />
      </Buttons>
    </Wrapper>
  );
};
