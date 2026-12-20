import envConfig from '@/configs/envConfig';
import { createNexusClient } from 'nexus-frontend';

// A real axios instance (see nexus-frontend's README) whose responses are
// typed as nexus-backend's successResponse() envelope ({success, data,
// message}) and whose failures are thrown as a NexusError instead of a raw
// AxiosError -- every endpoint on this backend responds that way.
const publicApi = createNexusClient({
  baseURL: `${envConfig.backendURL}/api`,
  withCredentials: true,
});

export default publicApi;
