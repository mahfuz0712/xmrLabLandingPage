  export const mongoConfig =  {
    subDomain: process.env.DB_SUBDOMAIN!,
    userName: process.env.DB_USERNAME!,
    password: process.env.DB_PASSWORD!,
    cluster: process.env.DB_CLUSTER!,
    dbName: process.env.DB_NAME!,
  };