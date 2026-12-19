import { AxiosError } from "axios";
import { setAccessToken, clearAccessToken } from "@/store/authStore";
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
        const { data } = await publicApi.post<{ accessToken?: string }>("/auth/refresh");
        if (!data.accessToken) throw new Error("No access token returned on refresh");
        setAccessToken(data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return instance(originalRequest);
      } catch (refreshError) {
        clearAccessToken();
        return Promise.reject(refreshError);
      }
    },
  );
}
