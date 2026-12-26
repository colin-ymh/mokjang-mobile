/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import CheckButton from '../src/components/atoms/common/button/check-button';

jest.mock('react-native-config', () => ({}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
  },
}));
jest.mock('@react-native-seoul/kakao-login', () => ({
  getProfile: jest.fn(),
  loginWithKakaoAccount: jest.fn(),
}));
jest.mock('@react-native-seoul/naver-login', () => ({
  __esModule: true,
  default: {initialize: jest.fn(), login: jest.fn(), getProfile: jest.fn()},
}));
jest.mock('@dr.pogodin/react-native-webview', () => 'WebView');
jest.mock('@react-native-cookies/cookies', () => ({
  set: jest.fn(),
  get: jest.fn(),
  clearAll: jest.fn(),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

// Regression: an SVG asset loaded as a number caused a native render error.
test('renders the shared check button', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<CheckButton value={true} />);
  });
});
