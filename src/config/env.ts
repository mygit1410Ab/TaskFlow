import Config from 'react-native-config';

export type Environment = 'development' | 'staging' | 'production';

function required(key: string): string {
  const value = Config[key];
  if (!value) {
    throw new Error(`Missing required env var "${key}" - check ENVFILE and your .env.<environment> file`);
  }
  return value;
}

export const env = {
  name: (Config.ENVIRONMENT as Environment) || 'development',
  appName: required('APP_NAME'),
  firestoreTasksCollection: required('FIRESTORE_TASKS_COLLECTION'),
  syncDebugLogging: Config.SYNC_DEBUG_LOGGING === 'true',
};

export const isProduction = env.name === 'production';
