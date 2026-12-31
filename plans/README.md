# Plan packages

[简体中文](#简体中文)

Start with [a browser account](chatgpt/runtime.ts) or [a local ACP client](antigravity/runtime.ts). Add a folder with a lowercase ID, for example `example_plan`. Use a distinct ID if Cete already offers the vendor's API. Each folder is discovered and bundled independently.

1. Export `manifest`, `activate(host)` and `quota` from `runtime.ts`. Use API version 1, a unique quota source, a semantic version, bilingual copy and a trusted HTTPS help link. Leave `legacyProfile` unset for new packages. It exists only for migrations.
2. An account exports `transport` and a fixed HTTPS base. Use the host vault to seal credentials, return public account data only, and send requests through the supplied transport. A local client exports `harness` and a blank URL. Verify the publisher and installation path before any launch. Keep credentials in the client. Review any new platform imports in the dependency test.
3. Return quota windows with group, name, remaining percent from 0 to 100 and optional reset time in Unix milliseconds. The most restrictive current window drives the badge. Set `badge.image` and `badge.staticImage` to standalone SVG masks containing `{{percent}}`. [Water](water.ts) is one example. A circle can use `pathLength="100" stroke-dasharray="{{percent}} 100"`. No script, external assets or DOM access. Omit the badge for a regular icon.
4. Run `pnpm run verify` and `pnpm run build` in this repository. Output is a matching `<id>.json` and `<id>.cjs` pair under `out/cete-plans/`. A push to main also produces a CI artifact. In a development installation, stop the app and deploy the reviewed pair to `apps/desktop/dist/cete-plans/`. Start the existing desktop build without rebuilding it. Select the package in Marketplace, install and test it. Keep both files together when updating and retain the previous pair for rollback.

Native modules have the privileges of the application. Ship reviewed pairs through the trusted desktop distribution or an administrator-managed installation. Do not modify signed app bundles in place. Checksums detect mismatches and do not authenticate a publisher. Online catalogs and workspace folders have no permission to deliver executable modules.

## 简体中文

参考[浏览器账号](chatgpt/runtime.ts)或[本机 ACP 客户端](antigravity/runtime.ts)。新建小写 ID 目录，例如 `example_plan`。已有同品牌 API 服务商时，请为订阅选择另一个 ID。每个目录独立发现和构建。

1. 在 `runtime.ts` 导出 `manifest`、`activate(host)` 和 `quota`。使用 API 版本 1、唯一的用量来源、语义化版本、双语文案和可信的 HTTPS 帮助链接。新插件省略仅供迁移使用的 `legacyProfile`。
2. 浏览器账号导出 `transport` 和固定 HTTPS 地址。使用宿主的系统加密接口保护凭据，只返回公开账号数据，通过注入的传输接口发出请求。本机客户端导出 `harness`，URL 留空。启动前验证程序签名和安装路径，凭据留在客户端。新增系统模块依赖时同步审核依赖边界测试。
3. 返回各组额度的分组、名称、0 到 100 的剩余百分比和可选的 Unix 毫秒重置时间。图标显示当前最紧张的额度。将 `badge.image` 和 `badge.staticImage` 设为含 `{{percent}}` 的独立 SVG 遮罩，分别用于动态和静止状态。参考[水位](water.ts)，也可以用 `pathLength="100" stroke-dasharray="{{percent}} 100"` 画环形。禁止脚本、外部资源和 DOM 访问。不提供动效时显示普通图标。
4. 在本仓库运行 `pnpm run verify` 和 `pnpm run build`。输出位于 `out/cete-plans/`，每个插件包含配套的 `<id>.json` 与 `<id>.cjs`。推送主分支也会生成 CI 产物。开发环境下先退出应用，把审核过的文件对放到 `apps/desktop/dist/cete-plans/`，再启动已有构建，在插件市场安装并测试。更新时同时替换两个文件，保留上一版方便回退。

原生模块具有应用权限。请通过受信任的桌面发行流程或管理员管理的安装目录部署审核过的插件。不要直接修改签名应用包。摘要能检查文件是否匹配，不能验证发布者身份。在线市场和工作目录没有分发可执行模块的权限。
