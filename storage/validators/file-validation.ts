import { ValidationError } from "@/shared/errors";

const ALLOWED_RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface IncomingFile {
  mimeType: string;
  sizeBytes: number;
  fileName: string;
}

export function validateResumeFile(file: IncomingFile): void {
  if (!ALLOWED_RESUME_MIME_TYPES.has(file.mimeType)) {
    throw new ValidationError("Resume must be a PDF or Word document (.pdf, .doc, .docx)");
  }

  if (file.sizeBytes > MAX_RESUME_SIZE_BYTES) {
    throw new ValidationError("Resume file size must not exceed 5MB");
  }

  if (!file.fileName || file.fileName.length > 255) {
    throw new ValidationError("Invalid file name");
  }
}
