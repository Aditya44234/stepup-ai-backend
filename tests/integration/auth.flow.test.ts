import { beforeAll, afterAll, afterEach, describe, expect, it } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { authService } from "@/modules/auth/auth.service";
import { UserModel } from "@/database/models/user.model";
import { SessionModel } from "@/database/models/session.model";
import { ROLES } from "@/shared/constants/roles";

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 60_000);

afterEach(async () => {
  await UserModel.deleteMany({});
  await SessionModel.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe("Auth flow (Phase 1)", () => {
  it("registers a new student with an unverified account", async () => {
    const result = await authService.register({
      email: "student1@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.STUDENT,
    });

    expect(result.userId).toBeDefined();
    expect(result.verificationToken).toBeDefined();

    const user = await UserModel.findById(result.userId).lean();
    expect(user?.emailVerified).toBe(false);
    expect(user?.status).toBe("pending");
  });

  it("rejects duplicate registration for the same email", async () => {
    await authService.register({
      email: "dup@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.STUDENT,
    });

    await expect(
      authService.register({
        email: "dup@example.com",
        password: "Another!Passw0rd",
        role: ROLES.RECRUITER,
      })
    ).rejects.toThrow(/already exists/i);
  });

  it("blocks login before email verification", async () => {
    await authService.register({
      email: "unverified@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.STUDENT,
    });

    await expect(
      authService.login({
        email: "unverified@example.com",
        password: "Str0ng!Passw0rd",
        ipAddress: "127.0.0.1",
      })
    ).rejects.toThrow(/verify your email/i);
  });

  it("verifies email, logs in, resolves the session, and logs out", async () => {
    const { verificationToken } = await authService.register({
      email: "student2@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.STUDENT,
    });

    await authService.verifyEmail(verificationToken);

    const loginResult = await authService.login({
      email: "student2@example.com",
      password: "Str0ng!Passw0rd",
      ipAddress: "127.0.0.1",
    });

    expect(loginResult.requiresTwoFactor).toBe(false);
    expect(loginResult.sessionToken).toBeTruthy();
    expect(loginResult.user.email).toBe("student2@example.com");

    const sessionUser = await authService.getSessionUser(loginResult.sessionToken!);
    expect(sessionUser.id).toBe(loginResult.user.id);

    await authService.logout(loginResult.sessionToken!);

    await expect(authService.getSessionUser(loginResult.sessionToken!)).rejects.toThrow(
      /session expired or invalid/i
    );
  });

  it("locks the account after repeated failed login attempts", async () => {
    const { verificationToken } = await authService.register({
      email: "lockout@example.com",
      password: "Correct!Passw0rd",
      role: ROLES.STUDENT,
    });
    await authService.verifyEmail(verificationToken);

    for (let i = 0; i < 5; i += 1) {
      await expect(
        authService.login({
          email: "lockout@example.com",
          password: "Wrong!Passw0rd",
          ipAddress: "127.0.0.1",
        })
      ).rejects.toThrow();
    }

    await expect(
      authService.login({
        email: "lockout@example.com",
        password: "Correct!Passw0rd",
        ipAddress: "127.0.0.1",
      })
    ).rejects.toThrow(/temporarily locked/i);
  });

  it("resets password via token and revokes existing sessions", async () => {
    const { verificationToken } = await authService.register({
      email: "reset@example.com",
      password: "Old!Passw0rd1",
      role: ROLES.STUDENT,
    });
    await authService.verifyEmail(verificationToken);

    const loginResult = await authService.login({
      email: "reset@example.com",
      password: "Old!Passw0rd1",
      ipAddress: "127.0.0.1",
    });

    const forgotResult = await authService.forgotPassword("reset@example.com");
    expect(forgotResult?.resetToken).toBeTruthy();

    await authService.resetPassword(forgotResult!.resetToken, "New!Passw0rd2");

    // Old session must be revoked by the password reset.
    await expect(authService.getSessionUser(loginResult.sessionToken!)).rejects.toThrow();

    // New password logs in successfully.
    const newLogin = await authService.login({
      email: "reset@example.com",
      password: "New!Passw0rd2",
      ipAddress: "127.0.0.1",
    });
    expect(newLogin.sessionToken).toBeTruthy();
  });

  it("enrolls and enforces 2FA on subsequent logins", async () => {
    const { verificationToken } = await authService.register({
      email: "twofactor@example.com",
      password: "Str0ng!Passw0rd",
      role: ROLES.STUDENT,
    });
    await authService.verifyEmail(verificationToken);

    const user = await UserModel.findOne({ email: "twofactor@example.com" }).lean();
    const { secret } = await authService.initiateTwoFactorEnrollment(String(user!._id));

    // Import otplib dynamically to generate a valid current code for the test.
    const { authenticator } = await import("otplib");
    const code = authenticator.generate(secret);

    await authService.confirmTwoFactorEnrollment(String(user!._id), secret, code);

    const loginWithoutCode = await authService.login({
      email: "twofactor@example.com",
      password: "Str0ng!Passw0rd",
      ipAddress: "127.0.0.1",
    });
    expect(loginWithoutCode.requiresTwoFactor).toBe(true);
    expect(loginWithoutCode.sessionToken).toBeNull();

    const validCode = authenticator.generate(secret);
    const loginWithCode = await authService.login({
      email: "twofactor@example.com",
      password: "Str0ng!Passw0rd",
      ipAddress: "127.0.0.1",
      twoFactorCode: validCode,
    });
    expect(loginWithCode.sessionToken).toBeTruthy();
  });
});
