export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof HttpError) {
    return response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
  }

  if (error?.type === "entity.too.large") {
    return response.status(413).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body is too large.",
      },
    });
  }

  if (error?.type === "entity.parse.failed") {
    return response.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request body must contain valid JSON.",
      },
    });
  }

  console.error("Unexpected request error.", error);
  return response.status(500).json({
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred.",
    },
  });
}

