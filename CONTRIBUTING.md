# Contributing / 参与贡献

Use Node.js 24 and pnpm 11. Work in the official checkout under Cete so the compiler and catalog use the desktop app's public contracts and actual manifest validator. For a Cete checkout with a pinned submodule, run `git submodule update --init apps/desktop/official` and create your branch there. To work on the latest plugins in a fresh checkout, use the following steps.

```sh
git clone https://github.com/ZzimaR/cete.git
cd cete
pnpm install --frozen-lockfile
git clone https://github.com/ZzimaR/cete-plugins.git apps/desktop/official
cd apps/desktop/official
git switch -c feat/my-plugin
pnpm run market:build
pnpm run verify
```

- **Templates** belong in `market/<id>/manifest.json`. Start with [DeepWiki](market/deepwiki/manifest.json) or [Review notes](market/review_notes/manifest.json). Use schema version 1, a unique stable ID, a higher x.y.z version for every change and separate descriptions. Write English in the top-level `name` and `description` and Chinese in `locales.zh.description`. Set `locales.zh.name` only for a translated title. Keep product names unchanged. Never include tokens, grants, personal paths or embedded code. Regenerate the index and commit it with the manifest. Test with a local folder source before submitting. Merging to main updates the public catalog.
- **Plan packages** live in `plans/<id>/runtime.ts`. Follow the [author guide](plans/README.md) and run `pnpm run build`. Cete discovers releases through the signed channel. Browser-only plugins go under `views/`. No host registration edit is needed for another supported account or ACP client. These modules run as trusted application code. The import test catches unintended dependencies and provides no sandbox.
- CI checks against a pinned Cete commit. Update that pin deliberately when adopting a new SDK. Include behavior, compatibility, new network destinations or program arguments and checks in the pull request. Use a short bilingual title. Never use paid accounts or personal data in tests.

## 简体中文

使用 Node.js 24 和 pnpm 11。在 Cete 的 `apps/desktop/official` 子模块中开发，复用桌面端的公共类型和清单校验器。主仓库已固定子模块版本时，执行 `git submodule update --init apps/desktop/official`，安装依赖后在子模块内新建分支。要从头检出最新版插件，请按上方命令操作。

- **市场模板**放到 `market/<id>/manifest.json`。参考 [DeepWiki](market/deepwiki/manifest.json) 或[审查笔记](market/review_notes/manifest.json)。使用 v1 清单、唯一且稳定的 ID 和中英文说明。顶层 `name` 和 `description` 填英文，`locales.zh.description` 填中文。仅在标题需要翻译时填写 `locales.zh.name`，产品名保持不变。每次修改提高三段式版本号。禁止提交令牌、授权、个人路径和内嵌代码。重新生成索引并与清单一起提交，先使用本地文件夹市场测试。合入主分支后公开索引即更新。
- **订阅插件**的入口是 `plans/<id>/runtime.ts`。参阅[开发指南](plans/README.md#简体中文)，运行 `pnpm run build`。Cete 从签名目录发现可安装的插件。纯界面插件放在 `views/`。增加使用现有账号接口或 ACP 接口的客户端无需修改桌面端注册代码。模块作为受信任的应用代码运行，导入检查用于发现意外依赖，不能提供运行隔离。
- CI 固定到特定的 Cete 提交，升级 SDK 时按需调整。PR 使用简短的双语标题，说明行为、兼容性、新增网络地址或程序参数及检查结果。测试禁止使用付费账号或个人数据。
