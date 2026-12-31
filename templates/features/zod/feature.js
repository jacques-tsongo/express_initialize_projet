export default {
  id: "zod",
  label: "Zod",
  group: "validation",
  dependencies: {
    zod: "^4.6.7",
  },
  inject: {
    "api-imports": [
      "import {",
      "  validateListUsers,",
      "  validateCreateUser,",
      "  validateUpdateUser,",
      '} from "../middlewares/userValidation.js";',
    ],
    "api-user-validators": [
      "userValidators.list.push(validateListUsers);",
      "userValidators.create.push(validateCreateUser);",
      "userValidators.update.push(validateUpdateUser);",
    ],
  },
  conflicts: ["express-validator"],
};
