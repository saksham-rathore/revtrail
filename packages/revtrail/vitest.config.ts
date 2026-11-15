import { defineConfig } from "vitest/config";

const webModules = new URL("../../apps/web/node_modules/", import.meta.url).pathname;

export default defineConfig({
  resolve: {
    alias: [
      { find: /^react$/, replacement: `${webModules}react/index.js` },
      { find: /^react-dom\/client$/, replacement: `${webModules}react-dom/client.js` },
      { find: /^react-dom\/server$/, replacement: `${webModules}react-dom/server.node.js` },
    ],
  },
  test: {
    name: "revtrail-package",
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
