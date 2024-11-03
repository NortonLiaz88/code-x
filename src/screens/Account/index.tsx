import React from 'react';
import {AccountHomePage} from '../../modules/Account/pages';
import {AccountProvider} from '../../modules/Account/hooks/account';

export const Account: React.FC = () => {
  return (
    <AccountProvider>
      <AccountHomePage />
    </AccountProvider>
  );
};
