import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: unknown) {
    super(message, HTTP_STATUS.UNPROCESSABLE_ENTITY, "VALIDATION_ERROR", details);
  }
}
