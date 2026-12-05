import type { z } from "zod";
import type { User } from "../db/schema/users.js";
import type {
  CreateUserInput,
  userResponseSchema,
} from "../schemas/user.schemas.js";
import type { UsersService } from "../services/users.service.js";

type UserResponse = z.infer<typeof userResponseSchema>;

function toUserResponse(user: User): UserResponse {
  return {
    ...user,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export function createUsersController(service: UsersService) {
  return {
    async create(input: CreateUserInput) {
      return toUserResponse(await service.createUser(input));
    },
    async list() {
      return (await service.listUsers()).map(toUserResponse);
    },
  };
}

export type UsersController = ReturnType<typeof createUsersController>;
