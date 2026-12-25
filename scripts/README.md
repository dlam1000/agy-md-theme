# scripts 说明

| 文件名 | 用途 | 运行方式 |
| --- | --- | --- |
| `build.mjs` | 使用 esbuild 打包 MCP 服务端（`dist/server.mjs`）、工作区记录钩子（`dist/workspace-hook.mjs`）与单文件内联前端（`dist/app.html`），默认注入 `+dev.<YYYYMMDDHHmm>` 开发版本号并连同 `hooks.json` 部署到 `%USERPROFILE%\.gemini\config\plugins\agy-md-theme\`；支持 `--no-deploy`（仅编译不部署）与 `--release`（不附加 `+dev` 后缀）。 | `node scripts/build.mjs` |
