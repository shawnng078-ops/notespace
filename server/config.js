const DATABASE_VARIABLES = [
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
];

const LOOPBACK_DATABASE_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

function parseBooleanSetting(name, value) {
  if (value === undefined || value === "" || value === "false") {
    return false;
  }

  if (value === "true") {
    return true;
  }

  throw new Error(`${name} must be either true or false.`);
}

export function getPort(environment = process.env) {
  const port = Number.parseInt(environment.PORT ?? "3001", 10);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  return port;
}

export function getDatabaseSettings(environment = process.env) {
  const missing = DATABASE_VARIABLES.filter(
    (name) => typeof environment[name] !== "string" || environment[name] === "",
  );

  if (missing.length > 0) {
    return { config: null, missing };
  }

  const port = Number.parseInt(environment.DB_PORT, 10);

  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("DB_PORT must be an integer between 1 and 65535.");
  }

  const allowPublicKeyRetrieval = parseBooleanSetting(
    "DB_ALLOW_PUBLIC_KEY_RETRIEVAL",
    environment.DB_ALLOW_PUBLIC_KEY_RETRIEVAL,
  );

  if (
    allowPublicKeyRetrieval &&
    !LOOPBACK_DATABASE_HOSTS.has(environment.DB_HOST)
  ) {
    throw new Error(
      "DB_ALLOW_PUBLIC_KEY_RETRIEVAL may only be enabled for a loopback database host.",
    );
  }

  if (allowPublicKeyRetrieval && environment.NODE_ENV === "production") {
    throw new Error(
      "DB_ALLOW_PUBLIC_KEY_RETRIEVAL must not be enabled in production.",
    );
  }

  return {
    config: {
      host: environment.DB_HOST,
      port,
      user: environment.DB_USER,
      password: environment.DB_PASSWORD,
      database: environment.DB_NAME,
      charset: "utf8mb4",
      timezone: "Z",
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      allowPublicKeyRetrieval,
    },
    missing: [],
  };
}

