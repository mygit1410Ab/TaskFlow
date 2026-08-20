// Manual Jest mock - Notifee's native module isn't available under Jest,
// same reasoning as the other __mocks__/ entries.
const AuthorizationStatus = { NOT_DETERMINED: -1, DENIED: 0, AUTHORIZED: 1, PROVISIONAL: 2 };
const AndroidImportance = { NONE: 0, MIN: 1, LOW: 2, DEFAULT: 3, HIGH: 4 };
const TriggerType = { TIMESTAMP: 0, INTERVAL: 1 };

const notifee = {
  createChannel: jest.fn(() => Promise.resolve('task-reminders')),
  requestPermission: jest.fn(() => Promise.resolve({ authorizationStatus: AuthorizationStatus.AUTHORIZED })),
  createTriggerNotification: jest.fn(() => Promise.resolve('notification-id')),
  cancelTriggerNotification: jest.fn(() => Promise.resolve()),
  cancelNotification: jest.fn(() => Promise.resolve()),
};

module.exports = notifee;
module.exports.default = notifee;
module.exports.AuthorizationStatus = AuthorizationStatus;
module.exports.AndroidImportance = AndroidImportance;
module.exports.TriggerType = TriggerType;
