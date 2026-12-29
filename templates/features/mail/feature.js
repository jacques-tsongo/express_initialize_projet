export default {
  id: "mail",
  label: "Envoi d'e-mails (Nodemailer)",
  group: "tools",
  dependencies: {
    nodemailer: "^11.4.1",
  },
  env: {
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    SMTP_SECURE: "false",
    SMTP_USER: "",
    SMTP_PASSWORD: "",
    MAIL_FROM: "no-reply@example.com",
  },
  inject: {
    imports: 'import mailRoutes from "./routes/mail.js";',
    routes: 'app.use("/api", mailRoutes);',
  },
  conflicts: [],
};
