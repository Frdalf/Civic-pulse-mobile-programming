// Setup global Jest (Orang 1, Minggu 5).

// Reanimated 4 + worklets butuh native module yang tidak ada di Jest → mock minimal
// (lihat jest/reanimatedMock.js untuk alasannya).
jest.mock('react-native-worklets', () => ({}));
jest.mock('react-native-reanimated', () => require('./jest/reanimatedMock'));

// Safe area: mock resmi dari library (inset 0, frame tetap).
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
