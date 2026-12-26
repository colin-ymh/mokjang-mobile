import {AxiosResponse} from 'axios';
import authorizeAxios from '../authorize-axios';
import {OAUTH_PROVIDER} from '../../constants/common';
import {CustomError} from '../error/error';
import {IS_PRODUCTION, SERVER_URL, TEST_SERVER_URL} from '../../constants/env';

export enum IS_TEST {
  INTERNAL_TEST = 'internalTest',
  BETA_TEST = 'betaTest',
  PRODUCTION = 'production',
}

export enum AUTH {
  GOOGLE = 'google',
  NAVER = 'naver',
  KAKAO = 'kakao',
}

type getOAuthParams = {
  provider: AUTH;
};

type getTestAuthParams = {
  provider: string;
  providerId: string;
};

type getVerificationRequestParams = {};

type getVerificationRequestBody = {
  name: string;
  mobilePhone: string;
  isTest: IS_TEST;
};

type getVerificationVerifyBody = {
  code: string;
};

type getSignInBody = {
  privacyPolicyAgreed: boolean;
};

export class AuthApi {
  private _url: string;

  constructor(_useBaseURL: boolean) {
    this._url = IS_PRODUCTION
      ? SERVER_URL // 실제 사용할 url
      : TEST_SERVER_URL; // 개발용 url
  }

  /**
   * OAuth 요청
   * @param {getOAuthParams} params
   * @returns {Promise<AxiosResponse>}
   */
  public getOAuth = (params: getOAuthParams) => {
    const {provider} = params;

    const url = `${this._url}/auth/login/${provider}`;

    try {
      return url;
      // return await axios.get(url.toString());
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };
  //
  /**
   * 테스트용 로그인 (개발 검증용 — 백엔드 /auth/test/sign-in)
   * 응답 Set-Cookie로 세션 쿠키가 네이티브 쿠키에 자동 저장된다.
   * @param {getTestAuthParams} params
   * @returns {Promise<AxiosResponse>}
   */
  public getTestAuth = async (
    params: getTestAuthParams,
  ): Promise<AxiosResponse> => {
    const {provider, providerId} = params;

    const url = new URL(`/auth/test/sign-in`, this._url);
    try {
      return await authorizeAxios.post(url.toString(), undefined, {
        params: {provider, providerId, loginOption: 'test'},
      });
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * 인증번호 요청
   * @param {getVerificationRequestParams} params
   * @param {getVerificationRequestBody} body
   * @returns {Promise<AxiosResponse>}
   */
  public getVerificationRequest = async (
    params: getVerificationRequestParams,
    body: getVerificationRequestBody,
  ): Promise<AxiosResponse> => {
    const url = new URL('/auth/verification/request', this._url);

    try {
      return await authorizeAxios.post(url.toString(), body);
    } catch (serverError: any) {
      if (serverError.response) {
        const {data, status} = serverError.response;
        const message =
          typeof data?.message === 'string'
            ? data.message
            : `인증번호 요청 실패 (HTTP ${status})`;
        throw new CustomError(
          message,
          status,
          typeof data?.error === 'string' ? data.error : undefined,
        );
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * 인증번호 확인
   * @param {getVerificationVerifyBody} body
   * @returns {Promise<AxiosResponse>}
   */
  public getVerificationVerify = async (
    body: getVerificationVerifyBody,
  ): Promise<AxiosResponse> => {
    const url = new URL('/auth/verification/verify', this._url);

    try {
      return await authorizeAxios.post(url.toString(), body);
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * 로그인
   * @param {getSignInBody} body
   * @returns {Promise<AxiosResponse>}
   */
  public getSignIn = async (body: getSignInBody): Promise<AxiosResponse> => {
    const url = new URL('/auth/sign-in', this._url);

    try {
      return await authorizeAxios.post(url.toString(), body);
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * 네이티브 OAuth 로그인 교환
   * 네이티브 SDK(Kakao/Naver/Google)로 얻은 provider/providerId를 백엔드에
   * 넘겨 세션 토큰(accessToken/refreshToken) 또는 temporal 토큰을 받는다.
   * @returns {Promise<AxiosResponse>} 기존유저: {accessToken, refreshToken} / 신규: {temporal}
   */
  public getMobileAuth = async (body: {
    provider: OAUTH_PROVIDER;
    providerId: string;
  }): Promise<AxiosResponse> => {
    const url = new URL('/auth/mobile-login', this._url);

    try {
      return await authorizeAxios.post(url.toString(), body);
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * Temporal Token 이 쿠키에 존재하는지 확인
   * @returns {Promise<AxiosResponse>}
   */
  public getIsTemporalToken = async (): Promise<AxiosResponse> => {
    const url = new URL('/auth/temporal-token', this._url);

    try {
      return await authorizeAxios.get(url.toString());
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다',
          500,
          'Unknown Error',
        );
      }
    }
  };

  /**
   * 로그아웃 (쿠키 만료)
   * @returns {Promise<AxiosResponse>}
   */
  public getLogOut = async (): Promise<AxiosResponse> => {
    const url = new URL('/auth/logout', this._url);

    try {
      // 반드시 withCredentials: true 옵션을 사용해야
      // 브라우저가 쿠키를 전송하고, 응답의 Set-Cookie도 적용해 쿠키가 만료됨
      return await authorizeAxios.post(
        url.toString(),
        {},
        {withCredentials: true},
      );
    } catch (serverError: any) {
      if (serverError.response) {
        const {message, error, statusCode} = serverError.response.data;
        throw new CustomError(message, error, statusCode);
      } else {
        throw new CustomError(
          '알 수 없는 에러가 발생했습니다.',
          500,
          'Unknown Error',
        );
      }
    }
  };
}
