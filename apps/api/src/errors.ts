// One error shape for the whole API: { error: { code, message, fieldErrors? } }
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
  }

  static unauthorized(message = "You must be signed in.") {
    return new ApiError(401, "UNAUTHORIZED", message);
  }

  static notFound(message = "Not found.") {
    return new ApiError(404, "NOT_FOUND", message);
  }

  static badRequest(message: string, fieldErrors?: Record<string, string[]>) {
    return new ApiError(400, "BAD_REQUEST", message, fieldErrors);
  }
}
