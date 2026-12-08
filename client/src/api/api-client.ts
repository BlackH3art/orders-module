import axios, { type AxiosError, type AxiosRequestConfig } from 'axios';

import { env } from '@configs/env.ts';

/** Axios instance for the Orders API; every generated hook goes through it. */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
});

/** Orval mutator: runs the generated request config and resolves with the response body. */
export const apiRequest = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  return apiClient<T>({ ...config, ...options }).then(({ data }) => data);
};

/** Error type of generated hooks: the server answers with `ErrorResponse`. */
export type ErrorType<Error> = AxiosError<Error>;

export type BodyType<BodyData> = BodyData;
