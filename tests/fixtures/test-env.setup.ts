// NODE_ENV is already "test" under Vitest by default; not overridden here
// since process.env.NODE_ENV is a read-only property in this TS/Node setup.
process.env.MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/stepup-ai-test";
process.env.BETTER_AUTH_SECRET = "test-secret-value-at-least-32-characters-long";
process.env.BETTER_AUTH_URL = "http://localhost:3000";
process.env.LOG_LEVEL = "silent";
