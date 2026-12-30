import CookieManager from '@react-native-cookies/cookies';
import {
  clearAuthorizationSession,
  hasAuthorizationSession,
  setAuthorizationToken,
} from '../src/api/authorize-axios';
import {setUser} from '../src/redux/reducers/user-reducer';
import store from '../src/redux/store';

jest.mock('react-native-config', () => ({
  TEST_SERVER_PROTOCOL: 'https',
  TEST_SERVER_HOST: 'test.example.invalid',
}));

jest.mock('@react-native-cookies/cookies', () => ({
  get: jest.fn(),
  set: jest.fn(),
  clearByName: jest.fn(),
  flush: jest.fn(),
}));

const host = 'https://test.example.invalid';
const getCookies = jest.mocked(CookieManager.get);

beforeEach(() => jest.clearAllMocks());

test('keeps mobile sign-in cookies across launches and restores from a refresh-only session', async () => {
  await setAuthorizationToken({
    accessToken: 'fixture-access',
    refreshToken: 'fixture-refresh',
  });
  expect(CookieManager.set).toHaveBeenCalledWith(
    host,
    expect.objectContaining({
      name: 'MJRT',
      secure: true,
      httpOnly: true,
      expires: expect.any(String),
    }),
  );
  getCookies.mockResolvedValueOnce({
    MJRT: {name: 'MJRT', value: 'fixture-refresh'},
  });
  await expect(hasAuthorizationSession()).resolves.toBe(true);
  getCookies.mockResolvedValueOnce({
    MJTT: {name: 'MJTT', value: 'fixture-sign-up'},
  });
  await expect(hasAuthorizationSession()).resolves.toBe(false);
});

test('sign-out drops the signed-in state and removes only this service’s auth cookies', async () => {
  store.dispatch(setUser({id: 21, name: 'Fixture', mobilePhone: ''}));
  await clearAuthorizationSession();
  expect(store.getState().user.user.id).toBe(0);
  expect(CookieManager.clearByName).toHaveBeenNthCalledWith(1, host, 'MJAT');
  expect(CookieManager.clearByName).toHaveBeenNthCalledWith(2, host, 'MJRT');
  expect(CookieManager.clearByName).toHaveBeenNthCalledWith(3, host, 'MJTT');
});
