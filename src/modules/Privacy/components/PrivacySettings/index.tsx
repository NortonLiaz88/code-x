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

  // Every action here asks first (a speed bump): a clear question, what
  // will happen, and a button named after the action, never just "OK".
  const confirm = (
    title: string,
    message: string,
    confirmText: string,
    onConfirm: () => void,
    destructive = false,
  ) =>
    Alert.alert(title, message, [
      {text: t('common.cancel'), style: 'cancel'},
      {
        text: confirmText,
        style: destructive ? 'destructive' : 'default',
        onPress: onConfirm,
      },
    ]);

  const exportData = async () => {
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

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteMyAccount();
      await logout();
    } catch (err) {
      setDeleting(false);
      showError(err);
    }
  };

  const onExport = () =>
    confirm(
      t('privacy.exportConfirmTitle'),
      t('privacy.exportConfirmMessage'),
      t('privacy.exportConfirm'),
      exportData,
    );

  const onSignOut = () =>
    confirm(
      t('privacy.signOutTitle'),
      t('privacy.signOutMessage'),
      t('privacy.signOutConfirm'),
      logout,
    );

  const onDelete = () =>
    confirm(
      t('privacy.deleteTitle'),
      t('privacy.deleteMessage'),
      t('privacy.deleteConfirm'),
      deleteAccount,
      true,
    );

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
          onPress={onSignOut}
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
