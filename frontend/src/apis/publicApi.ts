import envConfig from '@/configs/envConfig';
import axios from 'axios';

const publicApi = axios.create({
  baseURL: envConfig.backendURL,
  withCredentials: true,
});

export default publicApi;