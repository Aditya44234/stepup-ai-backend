import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class ForbiddenError extends AppError {
  constructor(message = "You do not have permission to perform this action", details?: unknown) {
    super(message, HTTP_STATUS.FORBIDDEN, "FORBIDDEN", details);
  }
}
