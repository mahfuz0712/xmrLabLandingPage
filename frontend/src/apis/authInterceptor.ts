import { AxiosError } from "axios";
import { setAccessToken } from "@/store/authStore";
import publicApi from "@/apis/publicApi";
import type { AxiosInstance, InternalAxiosRequestConfig } from "axios";

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export function attachAuthInterceptor(instance: AxiosInstance) {
  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as RetryableRequest | undefined;
      const is401 = error.response?.status === 401;

      if (!originalRequest || !is401 || originalRequest._retry) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;
      try {
        const { data } = await publicApi.post<{
          data: { accessToken: string };
        }>("/auth/refresh");
        const newToken = data.data.accessToken;
        setAccessToken(newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        setAccessToken("");
        return Promise.reject(refreshError);
      }
    },
  );
}
