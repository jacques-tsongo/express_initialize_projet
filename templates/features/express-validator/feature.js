export default {
  id: "express-validator",
  label: "express-validator",
  group: "validation",
  dependencies: {
    "express-validator": "^7.3.2",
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
  conflicts: ["zod"],
};
