import { asc, eq } from "drizzle-orm";
import type { db } from "../db/index.js";
import { users } from "../db/schema/users.js";
import type { CreateUserInput } from "../schemas/user.schemas.js";

type Database = typeof db;

export function createUsersRepository(database: Database) {
  return {
    async create(input: CreateUserInput) {
      const [user] = await database
        .insert(users)
        .values({
          name: input.name,
          email: input.email.toLowerCase(),
        })
        .returning();
      if (!user) {
        throw new Error("User insert returned no row");
      }
      return user;
    },
    list() {
      return database.select().from(users).orderBy(asc(users.name));
    },
    findById(id: string) {
      return database.select().from(users).where(eq(users.id, id)).limit(1)
        .then(([user]) => user);
    },
  };
}

export type UsersRepository = ReturnType<typeof createUsersRepository>;
