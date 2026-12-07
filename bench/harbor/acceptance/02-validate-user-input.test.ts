import { describe, expect, it } from "vitest";

import * as users from "../src/user-service.js";

const service = () =>
  users.createUserService({
    repository: users.createInMemoryUserRepository(),
    now: () => new Date("2026-01-01T00:00:00Z"),
    nextId: () => "user-1",
  });

const ValidationError = () =>
  (users as Record<string, unknown>).ValidationError as new (...args: never[]) => Error;

const rejection = async (name: string, email: string) => {
  try {
    await service().register({ name, email });
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationError());
    return (error as { field: unknown }).field;
  }
  throw new Error(`register accepted ${JSON.stringify({ name, email })}`);
};

describe("register validation", () => {
  it("trims and lowercases before saving", async () => {
    const user = await service().register({ name: "  Ada  ", email: " ADA@Example.com " });
    expect(user.name).toBe("Ada");
    expect(user.email).toBe("ada@example.com");
  });

  it("rejects an empty or long name", async () => {
    expect(await rejection("   ", "ada@example.com")).toBe("name");
    expect(await rejection("a".repeat(101), "ada@example.com")).toBe("name");
    await expect(
      service().register({ name: "a".repeat(100), email: "ada@example.com" }),
    ).resolves.toBeDefined();
  });

  it.each(["ada", "ada@", "@example.com", "ada@@example.com", "a@b@example.com", "ada@example"])(
    "rejects the email %s",
    async (email) => {
      expect(await rejection("Ada", email)).toBe("email");
    },
  );

  it("checks the name first", async () => {
    expect(await rejection("", "not-an-email")).toBe("name");
  });

  it("finds an existing user by the normalised email", async () => {
    const registration = service();
    await registration.register({ name: "Ada", email: "ada@example.com" });
    await expect(
      registration.register({ name: "Ada", email: "ADA@example.com " }),
    ).rejects.toBeInstanceOf(users.EmailTakenError);
  });
});
