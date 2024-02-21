import {Destination, Interest, Knowledge} from '../../../models/create-user';

export type IRegisterUser = {
  username: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  programmingLanguages: string[];
  knowledge: Knowledge;
  interests: Interest;
  destination: Destination;
};
