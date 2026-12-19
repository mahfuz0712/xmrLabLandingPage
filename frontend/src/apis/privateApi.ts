import envConfig from '@/configs/envConfig';
import {getAccessToken} from "@/store/authStore";
import axios from 'axios';
import {attachAuthInterceptor} from "@/apis/authInterceptor";

const privateApi = axios.create({
  baseURL: `${envConfig.backendURL}/api`,
  withCredentials: true,
});

privateApi.interceptors.request.use(
  async (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
attachAuthInterceptor(privateApi);
export default privateApi;