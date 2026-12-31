export default {
  id: "variant",
  label: "Feature avec variante",
  group: "outils",
  option: {
    key: "mode",
    question: "Mode :",
    defaultValue: "a",
    choices: [
      { value: "a", label: "Mode A" },
      { value: "b", label: "Mode B" },
    ],
  },
  variants: {
    a: {
      dependencies: { "variant-a": "^1.0.0" },
      env: { VARIANT_MODE: "a" },
    },
    b: {
      dependencies: { "variant-b": "^2.0.0" },
      env: { VARIANT_MODE: "b" },
    },
  },
  inject: {
    startup: "const variantStartup = true;",
  },
  conflicts: [],
};
