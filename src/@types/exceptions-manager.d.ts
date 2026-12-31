// React Native doesn't publish types for this module. Only what
// src/services/monitoring/report.ts uses.
declare module 'react-native/Libraries/Core/ExceptionsManager' {
  interface ExceptionData {
    message: string;
    originalMessage: string | null;
    name: string | null;
    extraData?: object;
    [key: string]: unknown;
  }
  const ExceptionsManager: {
    unstable_setExceptionDecorator(
      decorator: ((data: ExceptionData) => ExceptionData) | null,
    ): void;
  };
  export default ExceptionsManager;
}
