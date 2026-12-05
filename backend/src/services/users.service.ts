import { ORPCError } from "@orpc/server";
import type { UsersRepository } from "../repositories/users.repository.js";
import type { CreateUserInput } from "../schemas/user.schemas.js";

export function createUsersService(usersRepository: UsersRepository) {
  return {
    async createUser(input: CreateUserInput) {
      try {
        return await usersRepository.create(input);
      } catch (error) {
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "23505" &&
          "constraint_name" in error &&
          error.constraint_name === "users_email_unique"
        ) {
          throw new ORPCError("BAD_REQUEST", {
            message: "A team member with that email already exists",
          });
        }
        throw error;
      }
    },
    listUsers() {
      return usersRepository.list();
    },
  };
}

export type UsersService = ReturnType<typeof createUsersService>;
