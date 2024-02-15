declare module '*.png';
declare module 'react-native-dotenv' {
  export const API_URL: string;
  export const WS_URL: string;
  export const API_KEY: string;

  export const OPEN_AI_KEY: string;
}

declare module '*.svg' {
  import React from 'react';
  import {SvgProps} from 'react-native-svg';
  const content: React.FC<SvgProps>;
  export default content;
}

declare module 'react-native-android-sms-listener';
