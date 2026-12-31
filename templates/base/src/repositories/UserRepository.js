import { InMemoryUserRepository } from "./InMemoryUserRepository.js";
// @inject:user-repository-imports

const repositories = {
  memory: InMemoryUserRepository,
  // @inject:user-repository-implementation
};

export const userRepository = new (repositories.selected ?? repositories.memory)();
