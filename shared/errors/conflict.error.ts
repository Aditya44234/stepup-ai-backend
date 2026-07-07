import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class ConflictError extends AppError {
  constructor(message = "Resource conflict", details?: unknown) {
    super(message, HTTP_STATUS.CONFLICT, "CONFLICT", details);
  }
}
