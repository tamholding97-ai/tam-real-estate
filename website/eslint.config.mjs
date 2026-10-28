import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __dirname = dirname(fileURLToPath(import.meta.url));
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  ...compat.extends("next/core-web-vitals"),
  { ignores: [".next/**", "node_modules/**", "out/**"] },
  // The site's photos are ready-made WebP files (public/img) and the draft's stylesheet styles the
  // <img> elements themselves, so next/image isn't used
  { rules: { "@next/next/no-img-element": "off" } },
];

export default eslintConfig;
