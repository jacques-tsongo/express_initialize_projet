const port = Number.parseInt(process.env.PORT, 10);

export const appConfig = {
  name: process.env.APP_NAME || "Mon application Express",
  env: process.env.NODE_ENV || "development",
  port: Number.isInteger(port) && port > 0 && port <= 65535 ? port : 3000,
};
