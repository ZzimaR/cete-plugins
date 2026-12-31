# Cete plugins

[简体中文](#简体中文) · [Cete](https://github.com/ZzimaR/cete) · [Catalog](market/index.json) · [Contributing](CONTRIBUTING.md)

[Preview the marketplace](docs/marketplace-en.png)

Open **Plugins → Marketplace** in Cete, review a template and confirm installation. For MCP, test the service, choose the tools and agents, then save and enable. A template never authorizes an operation. Review each request before it runs. Arguments go to the service and results can reach your model.

| Template | Use | Setup |
| --- | --- | --- |
| [DeepWiki](market/deepwiki) | Explore public repositories | No account |
| [Microsoft Learn](market/mslearn) | Find Microsoft documentation and code samples | No account |
| [GitHub](market/github) | Read issues, pull requests and code | Fine-grained read-only PAT for selected repos |
| [Linear](market/linear) | Check issues and project progress | API key with Read only |
| [Filesystem](market/filesystem_mcp) | Access a local directory | Choose an explicit directory and review the program before testing |
| [OpenCode](market/opencode_acp) | Connect an ACP engine | Install and sign in to the CLI |
| [OpenRouter](market/openrouter) | Configure a model provider | Provider API key |
| [Review notes](market/review_notes) | Create a review skill and agent | Add the copies you need |
| [Atelier Forest](market/atelier_theme) | Change colors and add two commands | Choose the theme |

Enter secrets only in Cete's credential fields. A local program runs as your OS user. Only run trusted packages from protected locations.

[ChatGPT](plans/chatgpt) and [Antigravity](plans/antigravity) are signed packages downloaded on demand. See the [UI SDK and publishing guide](plans/README.md). In a compatible Cete release, choose **Plugins → Marketplace**, open the plan, select **Install**, then sign in or connect. Installation recognizes existing profile files. Disconnect or sign out of all accounts to uninstall. Each package supplies its own sign-in flow, models, localized text, logo and animated quota badge. The online template index distributes JSON only.

## 简体中文

[预览插件市场](docs/marketplace-zh.png)

在 Cete 的「插件 → 插件市场」查看清单并确认安装。MCP 服务要先测试，再选择工具和智能体，最后保存并启用。安装清单不会授予操作权限，每次调用仍需确认。参数会发送给服务，返回值可能进入所选模型。

| 模板 | 用途 | 准备 |
| --- | --- | --- |
| [DeepWiki](market/deepwiki) | 了解公开仓库 | 无需账号 |
| [Microsoft Learn](market/mslearn) | 搜索微软文档和示例代码 | 无需账号 |
| [GitHub](market/github) | 阅读议题、拉取请求和代码 | 仅限指定仓库的细粒度只读个人令牌 |
| [Linear](market/linear) | 跟进任务与项目进度 | 只有 Read 权限的 API 密钥 |
| [Filesystem](market/filesystem_mcp) | 访问本地目录 | 测试前核对程序并指定明确目录 |
| [OpenCode](market/opencode_acp) | 连接 ACP 引擎 | 安装并登录命令行程序 |
| [OpenRouter](market/openrouter) | 配置模型服务商 | 服务商密钥 |
| [审查笔记](market/review_notes) | 创建审查技能和智能体 | 按需添加副本 |
| [松林主题](market/atelier_theme) | 更换配色，添加两个命令 | 选择主题 |

密钥只填在 Cete 的凭据输入框中。本地程序以当前系统用户的身份运行，请只使用可信且位于受保护目录中的程序。

[ChatGPT](plans/chatgpt) 和 [Antigravity](plans/antigravity) 均为按需下载的签名插件。参阅 [UI SDK 与发布指南](plans/README.md#简体中文)。使用支持这些插件的 Cete 版本，在「插件 → 插件市场」打开方案，选择「安装」，再登录或连接。安装后识别旧配置。断开连接或退出全部账号后可卸载。每个插件自带登录流程、模型、双语文案、标志和用量动画。在线模板索引只分发 JSON。参见[贡献指南](CONTRIBUTING.md#简体中文)。
