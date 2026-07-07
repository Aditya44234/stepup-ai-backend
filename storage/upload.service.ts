import { getCloudinaryClient } from "@/config/cloudinary.config";
import { validateResumeFile, type IncomingFile } from "@/storage/validators/file-validation";
import { createModuleLogger } from "@/config/logger.config";

const logger = createModuleLogger("upload.service");

export interface UploadResult {
  url: string;
  publicId: string;
}

/**
 * Storage layer abstraction: business logic (student.service, resume flows)
 * calls this, never Cloudinary's SDK directly, so swapping providers later
 * (S3, R2) only touches this file.
 */
export const uploadService = {
  async uploadResume(fileBuffer: Buffer, meta: IncomingFile, studentId: string): Promise<UploadResult> {
    validateResumeFile(meta);

    const cloudinary = getCloudinaryClient();

    const result = await new Promise<UploadResult>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "raw",
          folder: `stepup-ai/resumes/${studentId}`,
          use_filename: true,
          unique_filename: true,
        },
        (error, uploaded) => {
          if (error || !uploaded) {
            reject(error ?? new Error("Cloudinary upload failed with no error detail"));
            return;
          }
          resolve({ url: uploaded.secure_url, publicId: uploaded.public_id });
        }
      );
      uploadStream.end(fileBuffer);
    });

    logger.info({ studentId, publicId: result.publicId }, "Resume uploaded to Cloudinary");
    return result;
  },

  async deleteAsset(publicId: string): Promise<void> {
    const cloudinary = getCloudinaryClient();
    await cloudinary.uploader.destroy(publicId, { resource_type: "raw" });
    logger.info({ publicId }, "Asset deleted from Cloudinary");
  },
};
