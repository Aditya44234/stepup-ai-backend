import { HTTP_STATUS } from "@/shared/constants/http-status";

/**
 * Base class for all operational errors thrown intentionally by services.
 * The global error handler distinguishes these (safe to expose `message`)
 * from unexpected programming errors (which get a generic message instead).
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isOperational = true;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    code: string = "INTERNAL_ERROR",
    details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
