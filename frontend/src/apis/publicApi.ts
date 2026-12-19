import envConfig from '@/configs/envConfig';
import axios from 'axios';

const publicApi = axios.create({
  baseURL: `${envConfig.backendURL}/api`,
  withCredentials: true,
});

export default publicApi;