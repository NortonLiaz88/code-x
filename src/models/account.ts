export type IEditAccount = {
  username: string;
  email: string;
  // Only to change the password; left empty, it stays as it is.
  currentPassword?: string;
  newPassword?: string;
  passwordConfirmation?: string;

  soundEffects: boolean;
  hapticFeedback: boolean;
  notifications: boolean;
  animations: boolean;
};
