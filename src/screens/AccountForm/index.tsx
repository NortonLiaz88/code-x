import React from 'react';
import {AccountProvider} from '../../modules/Account/hooks/account';
import {EditAccountHomePage} from '../../modules/Account/pages/EditAccountForm';

export const AccountForm: React.FC = () => {
  return (
    <AccountProvider>
      <EditAccountHomePage />
    </AccountProvider>
  );
};
