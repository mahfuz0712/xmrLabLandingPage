const env = import.meta.env.VITE_ENV;
if (!env) {
  throw Error(
    "Vite Environment is not configured. Please check your .env file."
  );
}

const backendURL = import.meta.env.VITE_BACKEND_URL;
if (!backendURL) {
  throw Error(
    "Vite Backend URL is not configured. Please check your .env file."
  );
}

const bkashNumber = import.meta.env.VITE_BKASH_NUMBER;
if (!bkashNumber) {
  throw Error(
    "Vite Bkash Number is not configured. Please check your .env file."
  );
}

const envConfig = {
  env,
  backendURL,
  bkashNumber,
};

export default envConfig;