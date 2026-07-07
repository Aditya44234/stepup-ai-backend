import { AppError } from "@/shared/errors/app-error";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", details?: unknown) {
    super(message, HTTP_STATUS.UNAUTHORIZED, "UNAUTHORIZED", details);
  }
}
