const backendURL = import.meta.env.VITE_BACKEND_URL;
if (!backendURL) {
  throw Error("VITE_BACKEND_URL must be set in frontend/.env or Render environment.");
}

const bkashNumber = import.meta.env.VITE_BKASH_NUMBER;

const envConfig = {
  backendURL,
  bkashNumber,
};

export default envConfig;