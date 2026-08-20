declare module 'react-native-config' {
  export interface NativeConfig {
    ENVIRONMENT: string;
    APP_NAME: string;
    FIRESTORE_TASKS_COLLECTION: string;
    SYNC_DEBUG_LOGGING: string;
    [key: string]: string | undefined;
  }

  export const Config: NativeConfig;
  export default Config;
}
