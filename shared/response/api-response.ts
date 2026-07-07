import { NextResponse } from "next/server";
import { HTTP_STATUS } from "@/shared/constants/http-status";

export interface ApiSuccessBody<T> {
  success: true;
  data: T;
  message: string;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: Record<string, unknown>;
}

/**
 * Every controller returns through these helpers so the response shape is
 * identical across all ~80 endpoints in the platform, regardless of module.
 */
export const ApiResponse = {
  success<T>(
    data: T,
    message = "Request successful",
    statusCode: number = HTTP_STATUS.OK,
    meta?: Record<string, unknown>
  ): NextResponse<ApiSuccessBody<T>> {
    return NextResponse.json(
      { success: true, data, message, ...(meta ? { meta } : {}) },
      { status: statusCode }
    );
  },

  created<T>(data: T, message = "Resource created successfully", meta?: Record<string, unknown>) {
    return ApiResponse.success(data, message, HTTP_STATUS.CREATED, meta);
  },

  noContent(message = "No content"): NextResponse<ApiSuccessBody<null>> {
    return ApiResponse.success(null, message, HTTP_STATUS.NO_CONTENT);
  },

  error(
    code: string,
    message: string,
    statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
    details?: unknown,
    meta?: Record<string, unknown>
  ): NextResponse<ApiErrorBody> {
    return NextResponse.json(
      {
        success: false,
        error: { code, message, ...(details !== undefined ? { details } : {}) },
        ...(meta ? { meta } : {}),
      },
      { status: statusCode }
    );
  },
};
