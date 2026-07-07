export const ROLES = {
  STUDENT: "student",
  RECRUITER: "recruiter",
  INVESTOR: "investor",
  MENTOR: "mentor",
  ADMIN: "admin",
  SUPER_ADMIN: "superAdmin",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Role[] = Object.values(ROLES);

/** Roles that self-register through the public signup flow. */
export const SELF_REGISTERABLE_ROLES: Role[] = [
  ROLES.STUDENT,
  ROLES.RECRUITER,
  ROLES.INVESTOR,
  ROLES.MENTOR,
];

/** Roles for which 2FA is mandatory rather than optional. */
export const ROLES_REQUIRING_2FA: Role[] = [ROLES.ADMIN, ROLES.SUPER_ADMIN];

export const USER_STATUS = {
  PENDING: "pending",
  ACTIVE: "active",
  SUSPENDED: "suspended",
  BANNED: "banned",
} as const;

export type UserStatus = (typeof USER_STATUS)[keyof typeof USER_STATUS];
