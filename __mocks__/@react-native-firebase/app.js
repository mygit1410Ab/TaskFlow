// Manual Jest mock - the real native module isn't available outside a
// built app, so tests get a stand-in Firebase app instance instead.
module.exports = {
  getApp: jest.fn(() => ({ name: '[DEFAULT]' })),
};
