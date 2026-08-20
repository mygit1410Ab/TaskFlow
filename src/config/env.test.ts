import { env, isProduction } from './env';

describe('env', () => {
  it('reads and types values from react-native-config (mocked in __mocks__/react-native-config.js)', () => {
    expect(env.name).toBe('test');
    expect(env.appName).toBe('TaskFlow (Test)');
    expect(env.firestoreTasksCollection).toBe('tasks_test');
    expect(env.syncDebugLogging).toBe(false);
    expect(isProduction).toBe(false);
  });

  it('throws a clear error at import time when a required var is missing', () => {
    jest.resetModules();
    jest.doMock('react-native-config', () => ({ ENVIRONMENT: 'development', APP_NAME: 'TaskFlow' }));

    expect(() => require('./env')).toThrow(/FIRESTORE_TASKS_COLLECTION/);
  });
});
