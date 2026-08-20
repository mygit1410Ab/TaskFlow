// Manual Jest mock - react-native-config's real values come from the
// native ENVFILE build step, which doesn't exist under Jest. Stubbed to
// whatever env.ts's required() checks need to not throw at import time.
module.exports = {
  ENVIRONMENT: 'test',
  APP_NAME: 'TaskFlow (Test)',
  FIRESTORE_TASKS_COLLECTION: 'tasks_test',
  SYNC_DEBUG_LOGGING: 'false',
};
