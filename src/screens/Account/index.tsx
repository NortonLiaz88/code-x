import React from 'react';
import {AccountProvider} from '../../modules/Account/hooks/account';
import {AccountHomePage} from '../../modules/Account/pages/AccountHome';

export const Account: React.FC = () => {
  return (
    <AccountProvider>
      <AccountHomePage />
    </AccountProvider>
  );
};
