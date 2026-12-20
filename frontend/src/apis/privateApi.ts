import envConfig from '@/configs/envConfig';
import { getAccessToken } from "@/store/authStore";
import { createNexusClient } from "nexus-frontend";

const privateApi = createNexusClient({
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

// No response interceptor here for the "access token expired, refresh and
// retry" case: nexus-frontend's client already converts a failed response
// into a thrown NexusError (see apis/publicApi.ts), which doesn't carry the
// original request config the way a raw AxiosError does -- so there's
// nothing left for an interceptor to replay. See apis/authRetry.ts, which
// wraps a *call* (not the client) and simply invokes it again on a 401.
export default privateApi;
