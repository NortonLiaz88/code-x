export type IEditAccount = {
  username: string;
  email: string;
  password: string;
  passwordConfirmation?: string;

  soundEffects: boolean;
  hapticFeedback: boolean;
  notifications: boolean;
  animations: boolean;
};
