import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import supertest from "supertest";
import { createMailService, getMailConfig } from "../src/services/mailService.js";
import mailRoutes from "../src/routes/mail.js";

function createFakeTransport() {
  const sentMessages = [];
  return {
    sentMessages,
    async sendMail(message) {
      sentMessages.push(message);
      return {
        messageId: "fake-message-id",
        accepted: [message.to],
        rejected: [],
        response: "250 OK",
      };
    },
  };
}

test("getMailConfig lit les variables SMTP avec des valeurs par défaut", () => {
  const config = getMailConfig({});
  assert.equal(config.host, "localhost");
  assert.equal(config.port, 1025);
  assert.equal(config.secure, false);
  assert.equal(config.auth, null);
  assert.equal(config.from, "no-reply@example.com");
});

test("createMailService envoie un e-mail via un transport injecté", async () => {
  const transport = createFakeTransport();
  const service = createMailService({
    transport,
    config: { from: "Mon Application <no-reply@example.com>" },
  });

  const result = await service.sendMail({
    to: "destinataire@example.com",
    subject: "Bonjour",
    text: "Contenu du message",
  });

  assert.equal(result.messageId, "fake-message-id");
  assert.deepEqual(result.accepted, ["destinataire@example.com"]);
  assert.equal(transport.sentMessages.length, 1);
  assert.deepEqual(transport.sentMessages[0], {
    from: "Mon Application <no-reply@example.com>",
    to: "destinataire@example.com",
    subject: "Bonjour",
    text: "Contenu du message",
  });
});

test("POST /api/mail/example envoie un e-mail sans serveur SMTP réel", async () => {
  const transport = createFakeTransport();
  const service = createMailService({
    transport,
    config: { from: "no-reply@example.com" },
  });
  const app = express();
  app.use(express.json());
  app.set("mailService", service);
  app.use("/api", mailRoutes);

  const response = await supertest(app)
    .post("/api/mail/example")
    .send({ to: "test@example.com", subject: "Test", text: "Message de test" });

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.messageId, "fake-message-id");
  assert.equal(transport.sentMessages[0].to, "test@example.com");
  assert.equal(transport.sentMessages[0].subject, "Test");
});

test("POST /api/mail/example valide les champs requis (400)", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api", mailRoutes);

  const response = await supertest(app).post("/api/mail/example").send({ to: "test@example.com" });
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});
