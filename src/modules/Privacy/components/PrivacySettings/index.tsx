import React, {useState} from 'react';
import {Share} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {showToast} from '../../../../utils/toast';

import {DocumentDownload} from 'iconsax-react-native';

import {ListGroup, ListRow} from '../../../../components/List';
import {useConfirmDialog} from '../../../../components/ConfirmDialog';
import {useAuthProvider} from '../../../Auth/hooks/use-auth';
import {forgetQueues} from '../../../Chat/utils/question-queue';
import {deleteMyAccount, exportMyData} from '../../service/privacy-service';
import {t} from '../../../../i18n';

const showError = (err: unknown) =>
  showToast({
    type: 'error',
    title: t('common.error'),
    message: err instanceof Error ? err.message : t('common.somethingWrong'),
  });

/**
 * Privacy policy, data export, sign out and account deletion (RNF-08), as
 * list rows. Deleting sits alone at the bottom in red, away from the rest.
 */
export const PrivacySettings: React.FC = () => {
  const {navigate} = useNavigation();
  const {logout} = useAuthProvider();
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {confirm: ask, dialog} = useConfirmDialog();

  // Every action here asks first (a speed bump): a clear question, what
  // will happen, and a button named after the action, never just "OK".
  const confirm = (
    title: string,
    message: string,
    confirmText: string,
    onConfirm: () => void,
    destructive = false,
  ) => ask({title, message, confirmText, onConfirm, destructive});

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
      await forgetQueues().catch(() => undefined);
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
    <>
      <ListGroup title={t('privacy.section')} footnote={t('privacy.note')}>
        <ListRow
          label={t('privacy.policy')}
          onPress={() => navigate('PrivacyPolicy')}
        />
        <ListRow
          label={t('privacy.export')}
          icon={DocumentDownload}
          loading={exporting}
          onPress={onExport}
        />
      </ListGroup>
      <ListGroup>
        <ListRow label={t('privacy.signOut')} onPress={onSignOut} />
        <ListRow
          label={t('privacy.delete')}
          danger
          loading={deleting}
          onPress={onDelete}
        />
      </ListGroup>
      {dialog}
    </>
  );
};
