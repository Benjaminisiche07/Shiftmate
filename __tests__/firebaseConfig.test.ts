jest.mock('firebase/auth/react-native', () => ({
  getAuth: jest.fn(),
  initializeAuth: jest.fn(),
  getReactNativePersistence: jest.fn(),
}), { virtual: true });
jest.mock('@react-native-async-storage/async-storage', () => ({}));

import { auth, db } from '../app/firebaseConfig';

describe('Firebase Configuration', () => {
  it('should initialize auth', () => {
    expect(auth).toBeDefined();
  });

  it('should initialize firestore', () => {
    expect(db).toBeDefined();
  });
});
