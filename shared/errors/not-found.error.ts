import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", details?: unknown) {
    super(message, HTTP_STATUS.NOT_FOUND, "NOT_FOUND", details);
  }
}
