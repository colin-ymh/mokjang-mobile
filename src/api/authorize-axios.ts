import axios from 'axios';
import {Platform} from 'react-native';
import CookieManager from '@react-native-cookies/cookies';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../constants/env';
import {CustomError} from './error/error';
import store from '../redux/store';
import {setUser} from '../redux/reducers/user-reducer';
import {DEFAULT_USER} from '../constants/default/default';

const API_URL = IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL;
const SESSION_COOKIE_AGE = 30 * 24 * 60 * 60 * 1000;
const secure = API_URL.startsWith('https:');
const authorizeAxios = axios.create({baseURL: API_URL, withCredentials: true});
let generation = 0;
let rotating: Promise<void> | undefined;
let cookieWrites = Promise.resolve<unknown>(undefined);

type Tokens = {
  temporalToken?: string;
  accessToken?: string;
  refreshToken?: string;
};

export async function hasAuthorizationSession() {
  const cookies = await CookieManager.get(API_URL);
  return Boolean(cookies?.MJAT?.value || cookies?.MJRT?.value);
}

const flush = () =>
  Platform.OS === 'android' ? CookieManager.flush() : Promise.resolve();

export function setAuthorizationToken(tokens: Tokens) {
  const expires = new Date(Date.now() + SESSION_COOKIE_AGE).toISOString();
  const write = async () => {
    const {accessToken, refreshToken, temporalToken} = tokens;
    if (accessToken)
      await CookieManager.set(API_URL, {
        name: 'MJAT',
        value: accessToken,
        path: '/',
        secure,
        httpOnly: true,
        expires,
      });
    if (refreshToken)
      await CookieManager.set(API_URL, {
        name: 'MJRT',
        value: refreshToken,
        path: '/',
        secure,
        httpOnly: true,
        expires,
      });
    if (temporalToken)
      await CookieManager.set(API_URL, {
        name: 'MJTT',
        value: temporalToken,
        path: '/',
        secure,
        httpOnly: true,
      });
    await flush();
  };
  const pending = cookieWrites.then(write, write);
  cookieWrites = pending;
  return pending;
}

export async function clearAuthorizationSession() {
  generation++;
  // A refresh response can write native cookies even when its JS result is stale.
  await rotating?.catch(() => {});
  const clear = async () => {
    for (const name of ['MJAT', 'MJRT', 'MJTT']) {
      if (Platform.OS === 'ios') {
        await CookieManager.clearByName(API_URL, name);
      } else {
        await CookieManager.set(API_URL, {
          name,
          value: '',
          path: '/',
          secure,
          expires: new Date(0).toISOString(),
        });
      }
    }
    await flush();
  };
  const pending = cookieWrites.then(clear, clear);
  cookieWrites = pending;
  try {
    await pending;
  } finally {
    store.dispatch(setUser(DEFAULT_USER));
  }
}

function refreshAuthorization() {
  if (rotating) return rotating;
  const version = generation;
  rotating = (async () => {
    const cookies = await CookieManager.get(API_URL);
    if (!cookies?.MJRT?.value) return false;
    const {data} = await axios.post(
      `${API_URL}/auth/token/rotate`,
      {},
      {withCredentials: true, timeout: 15000},
    );
    if (version !== generation) return false;
    const tokens: Tokens = data?.data ?? data ?? {};
    if (tokens.accessToken || tokens.refreshToken) {
      await setAuthorizationToken(tokens);
    } else {
      const updated = await CookieManager.get(API_URL);
      if (version !== generation) return false;
      await setAuthorizationToken({
        accessToken: updated?.MJAT?.value,
        refreshToken: updated?.MJRT?.value,
      });
    }
    return version === generation;
  })()
    .then(refreshed => {
      if (!refreshed) throw new CustomError('No valid refresh session', 401);
    })
    .finally(() => {
      rotating = undefined;
    });
  return rotating;
}

authorizeAxios.interceptors.response.use(undefined, async error => {
  const request = error.config;
  const url = String(request?.url ?? '');
  if (
    error.response?.status !== 401 ||
    !request ||
    request._retry ||
    url.includes('/auth/verification/') ||
    url.includes('/auth/mobile') ||
    url.endsWith('/auth/sign-in')
  )
    throw error;

  request._retry = true;
  const version = generation;
  try {
    await refreshAuthorization();
  } catch (reason) {
    if (
      version === generation &&
      ((reason instanceof CustomError && reason.statusCode === 401) ||
        (axios.isAxiosError(reason) &&
          [401, 403].includes(reason.response?.status ?? 0)))
    ) {
      await clearAuthorizationSession();
    }
    if (reason instanceof CustomError) throw error;
    throw reason;
  }
  if (version !== generation) throw error;
  return authorizeAxios(request);
});

export default authorizeAxios;
