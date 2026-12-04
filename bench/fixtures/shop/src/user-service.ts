export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface RegisterUserInput {
  email: string;
  name: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | undefined>;
  save(user: User): Promise<void>;
}

export interface UserServiceDependencies {
  repository: UserRepository;
  now: () => Date;
  nextId: () => string;
}

export class EmailTakenError extends Error {
  constructor(readonly email: string) {
    super(`A user with the email ${email} already exists`);
    this.name = "EmailTakenError";
  }
}

export function createInMemoryUserRepository(): UserRepository {
  const users = new Map<string, User>();
  return {
    findByEmail: async (email) => users.get(email),
    save: async (user) => {
      users.set(user.email, user);
    },
  };
}

export function createUserService({ repository, now, nextId }: UserServiceDependencies) {
  return {
    async register(input: RegisterUserInput): Promise<User> {
      const existing = await repository.findByEmail(input.email);
      if (existing !== undefined) throw new EmailTakenError(input.email);
      const user: User = { id: nextId(), email: input.email, name: input.name, createdAt: now() };
      await repository.save(user);
      return user;
    },
  };
}
