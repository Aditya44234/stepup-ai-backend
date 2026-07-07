import { describe, expect, it, vi, beforeEach } from "vitest";
import { ROLES } from "@/shared/constants/roles";

vi.mock("@/modules/auth/auth.repository", () => {
  return {
    authRepository: {
      findByEmail: vi.fn(),
      createUser: vi.fn(),
      findById: vi.fn(),
      findByEmailVerificationTokenHash: vi.fn(),
      findByPasswordResetTokenHash: vi.fn(),
      markEmailVerified: vi.fn(),
      setEmailVerificationToken: vi.fn(),
      setPasswordResetToken: vi.fn(),
      resetPassword: vi.fn(),
      recordFailedLoginAttempt: vi.fn(),
      recordSuccessfulLogin: vi.fn(),
      enableTwoFactor: vi.fn(),
      disableTwoFactor: vi.fn(),
    },
    sessionRepository: {
      create: vi.fn(),
      findBySessionTokenHash: vi.fn(),
      findByRefreshTokenHash: vi.fn(),
      rotate: vi.fn(),
      revokeById: vi.fn(),
      revokeBySessionTokenHash: vi.fn(),
      revokeAllForUser: vi.fn(),
    },
  };
});

const { authRepository, sessionRepository } = await import("@/modules/auth/auth.repository");
const { authService } = await import("@/modules/auth/auth.service");

describe("authService.register (unit, repository mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws a ConflictError when the email is already registered", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce({
      _id: "existing-id",
      email: "taken@example.com",
    } as never);

    await expect(
      authService.register({ email: "taken@example.com", password: "Str0ng!Passw0rd", role: ROLES.STUDENT })
    ).rejects.toThrow(/already exists/i);

    expect(authRepository.createUser).not.toHaveBeenCalled();
  });

  it("hashes the password and stores an email verification token hash, never the raw token", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce(null);
    vi.mocked(authRepository.createUser).mockImplementationOnce(async (data) => {
      expect(data.passwordHash).not.toBe("Str0ng!Passw0rd");
      expect(data.emailVerificationTokenHash).toBeTruthy();
      return { _id: "new-user-id", ...data } as never;
    });

    const result = await authService.register({
      email: "new@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.RECRUITER,
    });

    expect(result.userId).toBe("new-user-id");
    expect(result.verificationToken).toBeTruthy();
    // The hash stored must never equal the raw token handed back to the caller.
    const createUserCallArg = vi.mocked(authRepository.createUser).mock.calls[0]![0];
    expect(createUserCallArg.emailVerificationTokenHash).not.toBe(result.verificationToken);
  });
});

describe("authService.login (unit, repository mocked)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws UnauthorizedError with a generic message when the user does not exist", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce(null);

    await expect(
      authService.login({ email: "ghost@example.com", password: "whatever", ipAddress: null })
    ).rejects.toThrow(/invalid email or password/i);
  });

  it("throws ForbiddenError when the account is currently locked", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce({
      _id: "id1",
      email: "locked@example.com",
      passwordHash: "irrelevant",
      role: ROLES.STUDENT,
      status: "active",
      emailVerified: true,
      twoFactorEnabled: false,
      failedLoginAttempts: 5,
      lockedUntil: new Date(Date.now() + 60_000),
    } as never);

    await expect(
      authService.login({ email: "locked@example.com", password: "whatever", ipAddress: null })
    ).rejects.toThrow(/temporarily locked/i);
  });

  it("throws ForbiddenError for banned/suspended accounts even with correct credentials", async () => {
    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce({
      _id: "id2",
      email: "banned@example.com",
      passwordHash: "irrelevant",
      role: ROLES.STUDENT,
      status: "banned",
      emailVerified: true,
      twoFactorEnabled: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
    } as never);

    await expect(
      authService.login({ email: "banned@example.com", password: "whatever", ipAddress: null })
    ).rejects.toThrow(/not permitted to sign in/i);
  });

  it("requires 2FA mandatorily for admin roles that have not enrolled", async () => {
    const { hashPassword } = await import("@/shared/utils/hash");
    const passwordHash = await hashPassword("Correct!Passw0rd");

    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce({
      _id: "id3",
      email: "admin@example.com",
      passwordHash,
      role: ROLES.ADMIN,
      status: "active",
      emailVerified: true,
      twoFactorEnabled: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
    } as never);

    await expect(
      authService.login({ email: "admin@example.com", password: "Correct!Passw0rd", ipAddress: null })
    ).rejects.toThrow(/two-factor authentication is mandatory/i);
  });

  it("signals requiresTwoFactor without issuing a session when 2FA is enabled but no code is given", async () => {
    const { hashPassword } = await import("@/shared/utils/hash");
    const passwordHash = await hashPassword("Correct!Passw0rd");

    vi.mocked(authRepository.findByEmail).mockResolvedValueOnce({
      _id: "id4",
      email: "twofa@example.com",
      passwordHash,
      role: ROLES.STUDENT,
      status: "active",
      emailVerified: true,
      twoFactorEnabled: true,
      twoFactorSecret: "SOMESECRETBASE32",
      failedLoginAttempts: 0,
      lockedUntil: null,
    } as never);

    const result = await authService.login({
      email: "twofa@example.com",
      password: "Correct!Passw0rd",
      ipAddress: null,
    });

    expect(result.requiresTwoFactor).toBe(true);
    expect(result.sessionToken).toBeNull();
    expect(sessionRepository.create).not.toHaveBeenCalled();
  });
});
