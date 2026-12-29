import pino from "pino";
import { env } from "./env.js";

const options = {
  level: env.logLevel,
  base: { service: env.appName },
};

let destination;

if (!env.isProduction && !env.isTest) {
  const { default: pretty } = await import("pino-pretty");
  destination = pretty({
    colorize: true,
    translateTime: "SYS:standard",
    ignore: "pid,hostname",
  });
}

export const logger = destination ? pino(options, destination) : pino(options);
