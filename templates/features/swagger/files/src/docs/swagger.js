const HTTP_METHODS = new Set(["get", "post", "put", "patch", "delete", "options", "head"]);

function joinRoutePaths(prefix, routePath) {
  const normalizedPrefix = prefix === "/" ? "" : prefix.replace(/\/+$/, "");
  const normalizedPath = routePath.startsWith("/") ? routePath : `/${routePath}`;
  const fullPath = `${normalizedPrefix}${normalizedPath}`;
  return fullPath === "" ? "/" : fullPath.replace(/\/+/g, "/");
}

function toOpenApiPath(expressPath) {
  return expressPath.replace(/:([A-Za-z0-9_]+)/g, "{$1}");
}

function collectStackRoutes(stack, prefix, routes) {
  for (const layer of stack ?? []) {
    if (layer.route) {
      const routePaths = Array.isArray(layer.route.path) ? layer.route.path : [layer.route.path];
      const methods = Object.keys(layer.route.methods ?? {})
        .map((method) => method.toLowerCase())
        .filter((method) => HTTP_METHODS.has(method) && layer.route.methods[method]);
      for (const routePath of routePaths) {
        const fullPath = joinRoutePaths(prefix, String(routePath));
        for (const method of methods) {
          routes.push({ path: fullPath, method });
        }
      }
      continue;
    }

    if (layer.name === "router" && Array.isArray(layer.handle?.stack)) {
      const mountPath = typeof layer.rawPath === "string" ? layer.rawPath : "/";
      collectStackRoutes(layer.handle.stack, joinRoutePaths(prefix, mountPath), routes);
    }
  }
}

export function collectRoutes(app) {
  const routes = [];
  const stack = app?.router?.stack ?? app?._router?.stack ?? [];
  collectStackRoutes(stack, "", routes);
  return routes;
}

function createOperation(method, openApiPath) {
  const operation = {
    tags: [openApiPath.split("/").filter(Boolean)[1] ?? "api"],
    summary: `${method.toUpperCase()} ${openApiPath}`,
    responses: {
      200: { description: "Succès" },
      ...(method === "post" ? { 201: { description: "Ressource créée" } } : {}),
      ...(method === "delete" ? { 204: { description: "Sans contenu" } } : {}),
      400: { description: "Requête invalide" },
      404: { description: "Ressource introuvable" },
    },
  };

  const parameters = [...openApiPath.matchAll(/\{([^}]+)\}/g)].map(([, name]) => ({
    name,
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
  if (parameters.length > 0) {
    operation.parameters = parameters;
  }

  if (["post", "put", "patch"].includes(method)) {
    operation.requestBody = {
      required: false,
      content: {
        "application/json": {
          schema: { type: "object" },
        },
      },
    };
  }

  return operation;
}

export function buildSwaggerDocument(app, options = {}) {
  const paths = {};

  for (const route of collectRoutes(app)) {
    if (!(route.path === "/api" || route.path.startsWith("/api/"))) {
      continue;
    }
    const openApiPath = toOpenApiPath(route.path);
    if (!paths[openApiPath]) {
      paths[openApiPath] = {};
    }
    if (!paths[openApiPath][route.method]) {
      paths[openApiPath][route.method] = createOperation(route.method, openApiPath);
    }
  }

  const sortedPaths = Object.fromEntries(
    Object.entries(paths)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([openApiPath, operations]) => [
        openApiPath,
        Object.fromEntries(
          Object.entries(operations).sort(([left], [right]) => left.localeCompare(right))
        ),
      ])
  );

  return {
    openapi: "3.0.3",
    info: {
      title: options.title ?? "Documentation API",
      version: options.version ?? "1.0.0",
    },
    paths: sortedPaths,
  };
}
