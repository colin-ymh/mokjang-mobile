import axios from 'axios';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../constants/env';
const API_URL = IS_PRODUCTION ? SERVER_URL : TEST_SERVER_URL;
import CookieManager from '@react-native-cookies/cookies';

const authorizeAxios = axios.create({
  baseURL: API_URL,
  withCredentials: true, // ✅ 쿠키 자동 포함
});

/**
 * ✅ 쿠키에 Access Token과 Refresh Token 저장
 */
export async function setAuthorizationToken({
  temporalToken,
  accessToken,
  refreshToken,
}: {
  temporalToken?: string;
  accessToken?: string;
  refreshToken?: string;
}) {
  try {
    // ✅ Access Token 저장
    if (accessToken) {
      await CookieManager.set(API_URL, {
        name: 'MJAT',
        value: accessToken,
        path: '/',
        secure: API_URL.startsWith('https:'),
        httpOnly: false, // 클라이언트에서 접근 가능
      });
    }

    // ✅ Refresh Token 저장
    if (refreshToken) {
      await CookieManager.set(API_URL, {
        name: 'MJRT',
        value: refreshToken,
        path: '/',
        secure: API_URL.startsWith('https:'),
        httpOnly: true, // 보안 강화를 위해 true
      });
    }

    // ✅ Temporal Token 저장
    if (temporalToken) {
      await CookieManager.set(API_URL, {
        name: 'MJTT',
        value: temporalToken,
        path: '/',
        secure: API_URL.startsWith('https:'),
        httpOnly: false, // 필요에 따라 true로 설정 가능
      });
    }
  } catch (error) {
    throw error;
  }
}

/**
 * ✅ Axios 응답 인터셉터: Access Token 만료 시 Refresh Token을 사용하여 재발급
 */
authorizeAxios.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    // 401 + 아직 재시도 안 한 요청만 (재귀/무한루프 방지)
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !String(originalRequest.url ?? '').includes('/auth/verification/') &&
      !String(originalRequest.url ?? '').endsWith('/auth/sign-in')
    ) {
      originalRequest._retry = true;

      try {
        const cookies = await CookieManager.get(API_URL);
        const refreshToken = cookies.MJRT?.value;
        if (!refreshToken) {
          await CookieManager.clearAll();
          return Promise.reject(error);
        }

        // rotate 성공 시 응답 Set-Cookie로 새 MJAT가 네이티브 쿠키에 자동 반영됨.
        const refreshResponse = await axios.post(
          `${API_URL}/auth/token/rotate`,
          {},
          {withCredentials: true},
        );

        // 백엔드가 body로도 토큰을 주면 명시 저장(객체 형태로 전달 — 기존 버그 수정).
        if (refreshResponse.data?.accessToken) {
          await setAuthorizationToken({
            accessToken: refreshResponse.data.accessToken,
            refreshToken: refreshResponse.data.refreshToken,
          });
        }

        // 갱신된 쿠키로 원 요청 재시도
        return authorizeAxios(originalRequest);
      } catch (refreshError) {
        await CookieManager.clearAll();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default authorizeAxios;
