import { describe, expect, it } from "vitest";

import {
  createInMemoryUserRepository,
  createUserService,
  EmailTakenError,
} from "../src/user-service.js";

const NOW = new Date("2026-01-01T00:00:00Z");

const service = () => {
  let id = 0;
  return createUserService({
    repository: createInMemoryUserRepository(),
    now: () => NOW,
    nextId: () => `user-${++id}`,
  });
};

describe("register", () => {
  it("saves and returns the new user", async () => {
    const users = service();
    const user = await users.register({ email: "ada@example.com", name: "Ada" });
    expect(user).toStrictEqual({ id: "user-1", email: "ada@example.com", name: "Ada", createdAt: NOW });
  });

  it("rejects an email that is already registered", async () => {
    const users = service();
    await users.register({ email: "ada@example.com", name: "Ada" });
    await expect(users.register({ email: "ada@example.com", name: "Ada" })).rejects.toThrow(
      EmailTakenError,
    );
  });
});
