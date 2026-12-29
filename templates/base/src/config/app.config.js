export const appConfig = {
  name: process.env.APP_NAME || "My Express Application",
  env: process.env.NODE_ENV || "development",
  port: Number.parseInt(process.env.PORT, 10) || 3000,
};
