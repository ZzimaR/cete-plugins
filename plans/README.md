# Plan packages

[简体中文](#简体中文)

Start with [a browser account](chatgpt/runtime.ts) or [a local ACP client](antigravity/runtime.ts). Add a folder with a lowercase ID, for example `example_plan`. Use a distinct ID if Cete already offers the vendor's API. Each folder is discovered and bundled independently.

1. Export `manifest`, `activate(host)` and `quota` from `runtime.ts`. Use API version 1, a unique quota source, a semantic version, bilingual copy and a trusted HTTPS help link. Leave `legacyProfile` unset for new packages. It exists only for migrations.
2. An account exports `transport` and a fixed HTTPS base. Use the host vault to seal credentials, return public account data only, and send requests through the supplied transport. A local client exports `harness` and a blank URL. Verify the publisher and installation path before any launch. Keep credentials in the client. Review any new platform imports in the dependency test.
3. Return quota windows with group, name, remaining percent from 0 to 100 and optional reset time in Unix milliseconds. The most restrictive current window drives the badge. Set `badge.image` and `badge.staticImage` to standalone SVG masks containing `{{percent}}`. [Water](water.ts) is one example. A circle can use `pathLength="100" stroke-dasharray="{{percent}} 100"`. No script, external assets or DOM access. Omit the badge for a regular icon.
4. Add a browser entry in `view.ts`. Declare supported surfaces in `manifest.views`. For account flows, declare the exact HTTPS `issuer` origin. Run `pnpm run verify` and `pnpm run build`. Unsigned builds in `out/` are for testing only.

### UI SDK

A [browser-only plugin](../examples/view) needs a manifest and a view under `views/<id>/`. It has no backend. Import [mount](ui.ts) and render the supplied snapshot with DOM text nodes. The SDK opens a private port to the host. It receives language, dark mode, reduced motion, surface and, for a plan, its connection flag, model names and public quota windows. Use `refresh()` for a fresh snapshot, `close()` to dismiss and `dispose()` on page hide. Quota reads share the host’s minute cache. Entry points can build different layouts for a page, a panel beside settings and a dialog. Bundle resources locally. Views have no host DOM, account identifiers, system tools, storage, desktop bridge or direct fetch access.

### Publish

Review sources and dependencies before signing. A backend runs in a dedicated Node worker with local program privileges. A worker is not a security boundary against malicious backend code. The browser sandbox is separate. Never sign third-party binaries without review.

On the designated Windows publisher account, run `./scripts/publish.ps1` to rebuild, sign and check. It uses a per-user DPAPI key outside the checkout. The one-time `-Initialize` option is only for a new channel. Preserve the protected key and its Windows account. Key loss or rotation needs a desktop trust-anchor update. Review the generated `channel/index.json` and new content-addressed archives. Commit both together and retain old archives for cached catalogs. CI verifies signatures using the public key only. Desktop never uses a key from the downloaded catalog. Installed versions stay pinned until uninstall and reinstall.

## 简体中文

参考[浏览器账号](chatgpt/runtime.ts)或[本机 ACP 客户端](antigravity/runtime.ts)。新建小写 ID 目录，例如 `example_plan`。已有同品牌 API 服务商时，请为订阅选择另一个 ID。每个目录独立发现和构建。

1. 在 `runtime.ts` 导出 `manifest`、`activate(host)` 和 `quota`。使用 API 版本 1、唯一的用量来源、语义化版本、双语文案和可信的 HTTPS 帮助链接。新插件省略仅供迁移使用的 `legacyProfile`。
2. 浏览器账号导出 `transport` 和固定 HTTPS 地址。使用宿主的系统加密接口保护凭据，只返回公开账号数据，通过注入的传输接口发出请求。本机客户端导出 `harness`，URL 留空。启动前验证程序签名和安装路径，凭据留在客户端。新增系统模块依赖时同步审核依赖边界测试。
3. 返回各组额度的分组、名称、0 到 100 的剩余百分比和可选的 Unix 毫秒重置时间。图标显示当前最紧张的额度。将 `badge.image` 和 `badge.staticImage` 设为含 `{{percent}}` 的独立 SVG 遮罩，分别用于动态和静止状态。参考[水位](water.ts)，也可以用 `pathLength="100" stroke-dasharray="{{percent}} 100"` 画环形。禁止脚本、外部资源和 DOM 访问。不提供动效时显示普通图标。
4. 在 `view.ts` 中添加浏览器入口，用 `manifest.views` 声明展示位置。账号插件声明精确的 HTTPS `issuer` 来源。运行 `pnpm run verify` 和 `pnpm run build`。`out/` 中的未签名构建仅供测试。

### UI SDK

[纯界面插件](../examples/view)只需要在 `views/<id>/` 下提供清单和界面，无需后台。导入 [mount](ui.ts)，用 DOM 文本节点渲染快照。SDK 通过专属端口接收语言、深色模式、减少动态效果和展示位置。订阅插件还可读取自己的连接状态、模型名称和公开额度窗口。使用 `refresh()` 获取快照，`close()` 关闭，页面隐藏时调用 `dispose()`。额度读取共用宿主的一分钟缓存。可为页面、与设置并排的侧栏和弹窗分别设计布局。资源随包提供。界面不能读取宿主 DOM、账号标识、系统工具、存储或桌面桥，不能直接发起网络请求。

### 发布

签名前审核源码和依赖。原生后台运行在单独的 Node 工作线程中，能运行本机程序。工作线程无法防御恶意后台代码，浏览器沙箱单独隔离。禁止直接签署未经审核的第三方二进制文件。

使用指定 Windows 发布账号运行 `./scripts/publish.ps1` 完成构建、签名和校验。DPAPI 密钥保存在仓库外，绑定当前用户。仅在创建新发布渠道时使用一次 `-Initialize`。妥善保管加密密钥和对应的 Windows 账号，丢失或轮换密钥需要更新桌面端信任公钥。审核生成的 `channel/index.json` 和以摘要命名的新压缩包，一起提交，保留旧包以兼容缓存目录。CI 仅用公钥验证签名。桌面端不会采用下载目录提供的公钥。已安装版本保持固定，卸载后重新安装可获取新版。
