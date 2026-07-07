import { ROLES, type Role } from "@/shared/constants/roles";

/**
 * Permissions are modeled as `resource:action` strings so new permissions can
 * be added without touching the RBAC middleware itself — only this file and
 * the ROLE_PERMISSIONS map need updates.
 */
export const PERMISSIONS = {
  PROFILE_READ_OWN: "profile:read:own",
  PROFILE_UPDATE_OWN: "profile:update:own",

  INTERNSHIP_CREATE: "internship:create",
  INTERNSHIP_UPDATE_OWN: "internship:update:own",
  INTERNSHIP_DELETE_OWN: "internship:delete:own",
  INTERNSHIP_APPROVE: "internship:approve",
  INTERNSHIP_READ_PUBLIC: "internship:read:public",

  APPLICATION_CREATE: "application:create",
  APPLICATION_READ_OWN: "application:read:own",
  APPLICATION_READ_FOR_OWN_INTERNSHIP: "application:read:for-own-internship",
  APPLICATION_UPDATE_STATUS: "application:update-status",

  RESUME_UPLOAD: "resume:upload",
  RESUME_READ_OWN: "resume:read:own",
  RESUME_READ_FOR_APPLICANT: "resume:read:for-applicant",

  DEAL_PIPELINE_READ_OWN: "deal-pipeline:read:own",
  DEAL_PIPELINE_READ_ALL: "deal-pipeline:read:all",

  USER_BAN: "user:ban",
  USER_APPROVE: "user:approve",
  USER_READ_ALL: "user:read:all",

  FEATURE_FLAG_MANAGE: "feature-flag:manage",
  AUDIT_LOG_READ: "audit-log:read",
  ADMIN_MANAGE: "admin:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [ROLES.STUDENT]: [
    PERMISSIONS.PROFILE_READ_OWN,
    PERMISSIONS.PROFILE_UPDATE_OWN,
    PERMISSIONS.INTERNSHIP_READ_PUBLIC,
    PERMISSIONS.APPLICATION_CREATE,
    PERMISSIONS.APPLICATION_READ_OWN,
    PERMISSIONS.RESUME_UPLOAD,
    PERMISSIONS.RESUME_READ_OWN,
  ],
  [ROLES.RECRUITER]: [
    PERMISSIONS.PROFILE_READ_OWN,
    PERMISSIONS.PROFILE_UPDATE_OWN,
    PERMISSIONS.INTERNSHIP_CREATE,
    PERMISSIONS.INTERNSHIP_UPDATE_OWN,
    PERMISSIONS.INTERNSHIP_DELETE_OWN,
    PERMISSIONS.APPLICATION_READ_FOR_OWN_INTERNSHIP,
    PERMISSIONS.APPLICATION_UPDATE_STATUS,
    PERMISSIONS.RESUME_READ_FOR_APPLICANT,
  ],
  [ROLES.INVESTOR]: [
    PERMISSIONS.PROFILE_READ_OWN,
    PERMISSIONS.PROFILE_UPDATE_OWN,
    PERMISSIONS.DEAL_PIPELINE_READ_OWN,
  ],
  [ROLES.MENTOR]: [PERMISSIONS.PROFILE_READ_OWN, PERMISSIONS.PROFILE_UPDATE_OWN],
  [ROLES.ADMIN]: [
    PERMISSIONS.PROFILE_READ_OWN,
    PERMISSIONS.PROFILE_UPDATE_OWN,
    PERMISSIONS.INTERNSHIP_APPROVE,
    PERMISSIONS.USER_BAN,
    PERMISSIONS.USER_APPROVE,
    PERMISSIONS.USER_READ_ALL,
    PERMISSIONS.DEAL_PIPELINE_READ_ALL,
    PERMISSIONS.AUDIT_LOG_READ,
  ],
  [ROLES.SUPER_ADMIN]: Object.values(PERMISSIONS),
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
