import nextPlugin from "@next/eslint-plugin-next";
import reactPlugin from "eslint-plugin-react";
import typescriptPlugin from "@typescript-eslint/eslint-plugin";
import typescriptParser from "@typescript-eslint/parser";

const eslintConfig = [
  {
    ignores: [".next/**", "next-env.d.ts", "public/**", "node_modules/**"],
  },
  {
    plugins: {
      "@next/next": nextPlugin,
      "react": reactPlugin,
      "@typescript-eslint": typescriptPlugin,
    },
    languageOptions: {
      parser: typescriptParser,
    },
    // Manually include the rules from next/core-web-vitals
    rules: {
       ...nextPlugin.configs['core-web-vitals'].rules,
       ...reactPlugin.configs.recommended.rules,
       ...typescriptPlugin.configs.recommended.rules,
       "react/react-in-jsx-scope": "off",
       "react/prop-types": "off",
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },
  {
     files: ["*.cjs"],
     rules: {
       "@typescript-eslint/no-require-imports": "off",
     },
  }
];

export default eslintConfig;
