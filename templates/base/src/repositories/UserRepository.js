import { InMemoryUserRepository } from "./InMemoryUserRepository.js";
// @inject:user-repository-imports

let UserRepositoryImplementation = InMemoryUserRepository;
// @inject:user-repository-implementation

export const userRepository = new UserRepositoryImplementation();
