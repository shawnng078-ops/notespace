const DATABASE_VARIABLES = [
  "DB_HOST",
  "DB_PORT",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
];

const LOOPBACK_DATABASE_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);
const RAILWAY_PRIVATE_HOST_PATTERN = /^[a-z0-9-]+\.railway\.internal$/i;

function isRailwayPrivateDatabase(environment) {
  return (
    typeof environment.RAILWAY_ENVIRONMENT_ID === "string" &&
    environment.RAILWAY_ENVIRONMENT_ID.length > 0 &&
    RAILWAY_PRIVATE_HOST_PATTERN.test(environment.DB_HOST)
  );
}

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
  const railwayPrivateDatabase = isRailwayPrivateDatabase(environment);

  if (
    allowPublicKeyRetrieval &&
    !LOOPBACK_DATABASE_HOSTS.has(environment.DB_HOST) &&
    !railwayPrivateDatabase
  ) {
    throw new Error(
      "DB_ALLOW_PUBLIC_KEY_RETRIEVAL may only be enabled for a loopback host or an identified Railway private database.",
    );
  }

  if (
    allowPublicKeyRetrieval &&
    environment.NODE_ENV === "production" &&
    !railwayPrivateDatabase
  ) {
    throw new Error(
      "DB_ALLOW_PUBLIC_KEY_RETRIEVAL in production requires an identified Railway private database.",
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

