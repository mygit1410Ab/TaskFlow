// Manual Jest mock for @react-native-firebase/firestore's modular API -
// see __mocks__/@react-native-firebase/app.js for why this exists.
module.exports = {
  getFirestore: jest.fn(() => ({})),
  collection: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
  setDoc: jest.fn(() => Promise.resolve()),
  query: jest.fn(() => ({})),
  where: jest.fn(() => ({})),
  getDocs: jest.fn(() => Promise.resolve({ docs: [] })),
};
