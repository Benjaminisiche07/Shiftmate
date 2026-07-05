import React from 'react';
import { render } from '@testing-library/react-native';
import Dashboard from '../app/screens/Dashboard';

// Mock Firebase
jest.mock('../app/firebaseConfig', () => ({
  auth: {
    currentUser: { uid: 'test-user-id', email: 'test@example.com' },
    signOut: jest.fn(),
  },
  db: {},
}));

// Mock Firestore functions
jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn(() => Promise.resolve({ empty: true, docs: [] })),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  addDoc: jest.fn(),
  serverTimestamp: jest.fn(),
  onSnapshot: jest.fn(() => jest.fn()), // Return unsubscribe function
}));

// Mock Navigation
const mockNavigation = {
  navigate: jest.fn(),
  replace: jest.fn(),
};

describe('Dashboard Screen', () => {
  it('renders correctly', () => {
    const { getByText } = render(<Dashboard navigation={mockNavigation} />);
    // It might show "Loading company..." initially
    expect(getByText('Loading company...')).toBeTruthy();
  });
});
