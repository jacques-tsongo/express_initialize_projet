export default {
  id: "pm2",
  label: "Gestion de processus (PM2)",
  group: "tools",
  devDependencies: {
    pm2: "^7.1.4",
  },
  scripts: {
    "pm2:start": "pm2 start ecosystem.config.cjs",
    "pm2:stop": "pm2 stop ecosystem.config.cjs",
    "pm2:delete": "pm2 delete ecosystem.config.cjs",
  },
  conflicts: [],
};
