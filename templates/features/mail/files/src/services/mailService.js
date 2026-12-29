import nodemailer from "nodemailer";

const DEFAULT_SMTP_HOST = "localhost";
const DEFAULT_SMTP_PORT = 1025;
const DEFAULT_MAIL_FROM = "no-reply@example.com";

function readString(source, key) {
  const value = source[key];
  if (value === undefined || value === null) {
    return "";
  }
  return String(value).trim();
}

function parsePort(rawValue) {
  if (!rawValue) {
    return DEFAULT_SMTP_PORT;
  }
  const port = Number(rawValue);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`SMTP_PORT doit être un entier entre 1 et 65535 (reçu : "${rawValue}").`);
  }
  return port;
}

function parseSecure(rawValue, port) {
  if (!rawValue) {
    return port === 465;
  }
  const normalized = rawValue.toLowerCase();
  if (normalized === "true" || normalized === "1") {
    return true;
  }
  if (normalized === "false" || normalized === "0") {
    return false;
  }
  throw new Error(`SMTP_SECURE doit valoir true ou false (reçu : "${rawValue}").`);
}

export function getMailConfig(source = process.env) {
  const host = readString(source, "SMTP_HOST") || DEFAULT_SMTP_HOST;
  const port = parsePort(readString(source, "SMTP_PORT"));
  const secure = parseSecure(readString(source, "SMTP_SECURE"), port);
  const user = readString(source, "SMTP_USER");
  const password = readString(source, "SMTP_PASSWORD") || readString(source, "SMTP_PASS");
  const from =
    readString(source, "MAIL_FROM") || readString(source, "SMTP_FROM") || DEFAULT_MAIL_FROM;

  if (password && !user) {
    throw new Error("SMTP_USER est requis lorsque SMTP_PASSWORD est défini.");
  }

  return Object.freeze({
    host,
    port,
    secure,
    auth: user ? Object.freeze({ user, pass: password }) : null,
    from,
  });
}

export function createMailTransport(config = getMailConfig()) {
  const transportOptions = {
    host: config.host,
    port: config.port,
    secure: config.secure,
  };
  if (config.auth) {
    transportOptions.auth = config.auth;
  }
  return nodemailer.createTransport(transportOptions);
}

export function createMailService(options = {}) {
  const config = options.config ?? getMailConfig();
  const transport = options.transport ?? createMailTransport(config);

  return {
    async sendMail({ to, subject, text = "", html } = {}) {
      if (typeof to !== "string" || !to.trim()) {
        throw new Error('Destinataire requis (champ "to").');
      }
      if (typeof subject !== "string" || !subject.trim()) {
        throw new Error('Sujet requis (champ "subject").');
      }

      const message = {
        from: config.from ?? DEFAULT_MAIL_FROM,
        to: to.trim(),
        subject: subject.trim(),
        text,
      };
      if (html) {
        message.html = html;
      }

      const info = await transport.sendMail(message);
      return {
        messageId: info.messageId ?? "",
        accepted: info.accepted ?? [],
        rejected: info.rejected ?? [],
        response: info.response ?? "",
      };
    },
  };
}

export const mailService = createMailService();
