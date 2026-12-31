export default {
  id: "upload",
  label: "Upload de fichiers (Multer)",
  group: "tools",
  dependencies: {
    multer: "^2.5.0",
  },
  inject: {
    imports: 'import uploadRoutes from "./routes/upload.js";',
    routes: 'app.use("/api", uploadRoutes);',
  },
  conflicts: [],
};
