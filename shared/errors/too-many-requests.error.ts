import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class TooManyRequestsError extends AppError {
  constructor(message = "Too many requests, please try again later", details?: unknown) {
    super(message, HTTP_STATUS.TOO_MANY_REQUESTS, "TOO_MANY_REQUESTS", details);
  }
}
