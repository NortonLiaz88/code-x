import { WorkStage } from './WorkStage';

export interface JwtDecodedToken {
  iat: number;
  payload: CredentialsToken;
}

export interface CredentialsToken {
  id: number;
  email: string;
  lastName: string;
  name: string;
  permission: Permission;
  workStage: WorkStage;
}

export interface Profile {
  userId: number;
  email: string;
  lastName: string;
  name: string;
  workStage: WorkStage;
}

export interface Permission {
  id: string;
  inspectPallets: boolean;
  name: string;
  notifications: boolean;
  showPallets: boolean;
}
