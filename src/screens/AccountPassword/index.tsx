import React from 'react';
import {AccountProvider} from '../../modules/Account/hooks/account';
import {AccountPasswordPage} from '../../modules/Account/pages/EditAccountForm';

export const AccountPassword: React.FC = () => {
  return (
    <AccountProvider>
      <AccountPasswordPage />
    </AccountProvider>
  );
};
