import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Next.js 15의 eslint-config-next는 아직 eslintrc 형식이라 FlatCompat으로 감싼다.
// `next lint`는 Next 16에서 제거되므로 ESLint CLI(`eslint .`)를 직접 쓴다.
const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "next-env.d.ts",
      "public/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      // 한글 카피에서 따옴표("·')를 그대로 쓰는 것이 이 프로젝트의 표기 관례다.
      // 화면에는 정상 출력되므로 스타일 규칙만 끄고, 버그성 규칙(no-html-link 등)은 유지한다.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default eslintConfig;
