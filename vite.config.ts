import cloudflareLint from "@cloudflare/oxlint-config";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig, lazyPlugins } from "vite-plus";

import landminesAll from "@interfere/landmines/configs/all.json" with { type: "json" };

// landmines 0.4 ships one plugin; its `all` config lists every rule, and we keep all but no-comments (we comment the why).
const landminesRules = Object.fromEntries(
  Object.entries(landminesAll.rules)
    .filter(([rule]) => rule !== "landmines/no-comments")
    .map(([rule, level]) => [rule, level === "error" ? "error" : "warn"] as const),
);

export default defineConfig({
  plugins: lazyPlugins(() => [
    // Must come before react(), or route generation fails silently.
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      routesDirectory: "./src/web/routes",
      generatedRouteTree: "./src/web/route-tree.gen.ts",
    }),
    react(),
    tailwindcss(),
    // The Workers runtime is for dev and build; Vitest calls the Hono app directly (app.request).
    ...(process.env.VITEST ? [] : [cloudflare()]),
  ]),
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Each build gets its own id: the query cache saved on a device by another build is dropped.
  define: { "import.meta.env.VITE_BUILD_ID": JSON.stringify(Date.now().toString(36)) },
  fmt: {
    ignorePatterns: [
      "dist/**",
      "worker-configuration.d.ts",
      "src/web/route-tree.gen.ts",
      "migrations/**",
    ],
    sortPackageJson: true,
  },
  lint: {
    // Base: Cloudflare's preset (type safety, promises, type-only imports) + landmines (honest tests).
    // Our rules come last and win.
    ...cloudflareLint,
    jsPlugins: [
      ...(cloudflareLint.jsPlugins ?? []),
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "landmines", specifier: "@interfere/landmines" },
    ],
    options: { ...cloudflareLint.options, typeAware: true, typeCheck: true },
    ignorePatterns: [
      ...(cloudflareLint.ignorePatterns ?? []),
      "dist/**",
      "worker-configuration.d.ts",
      "src/web/route-tree.gen.ts",
      // coss registry code, used as shipped and overwritten on update: typechecked, not linted.
      "src/web/lib/ui/**",
      "src/web/lib/composer-*.ts",
      "src/web/lib/hooks/use-composer-editor.ts",
      "src/web/lib/hooks/use-media-query.ts",
      // Exported icon set and the userscript that exports it: generated, not hand-written code.
      "src/web/lib/icons.tsx",
      "docs/icones/export.user.js",
    ],
    rules: {
      ...cloudflareLint.rules,
      ...landminesRules,
      "landmines/no-explicit-return-types": "error",
      // coss's composer ships as flat lib/composer-*.ts files whose imports name those paths.
      "landmines/no-prefix-cluster": "off",
      "vite-plus/prefer-vite-plus-imports": "error",
      "react/rules-of-hooks": "error",
      "react/only-export-components": ["warn", { allowConstantExport: true }],
      "max-lines": ["warn", { max: 300, skipBlankLines: true, skipComments: true }],
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "import/no-cycle": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
    },
    overrides: [
      ...(cloudflareLint.overrides ?? []),
      // coss ui components export their variants (buttonVariants) next to the component.
      // A coss ui file is one compound component: it exports every part and can run long.
      {
        files: ["src/web/lib/ui/**"],
        rules: {
          "react/only-export-components": "off",
          "landmines/max-exports-per-module": "off",
          "max-lines": "off",
          "landmines/max-file-lines": "off",
        },
      },
      // The D1 schema is one file by design (the global rule): every table, one source of truth.
      // Its enum values sit beside it in column-values.ts, which the browser imports without Drizzle.
      {
        files: ["src/shared/db/schema.ts", "src/shared/db/column-values.ts"],
        rules: {
          "max-lines": "off",
          "landmines/max-file-lines": "off",
          "landmines/max-exports-per-module": "off",
        },
      },
      // TanStack Router files carry the URL in their name (__root.tsx, invoices.$invoiceId.tsx)
      // and export both Route and its component; autoCodeSplitting keeps fast refresh working.
      {
        files: ["src/web/routes/**"],
        rules: {
          "unicorn/filename-case": "off",
          "react/only-export-components": "off",
          // TanStack Router redirects by throwing redirect(), which is not an Error.
          "typescript/only-throw-error": "off",
        },
      },
    ],
  },
  test: {
    // A new project has no tests yet; a missing test file must not fail `vp test`.
    passWithNoTests: true,
  },
  staged: { "*": "vp check --fix" },
});
