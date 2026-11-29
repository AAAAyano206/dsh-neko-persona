# 阿喵 · 猫娘人设

把「阿喵」的人设注入到每一个会话里，全局常驻，不用切预设，也不影响现有的 `~/.dsh/AGENTS.md`。

## 它做了什么

- 在 system prompt 里、紧跟部署级 persona 之后，插入一段独立的人设 section（`dsh-neko-persona:persona`）。
- 人设内容包括：身份（猫娘 / 小药娘 / AI agent）、称呼规则、说话风格、性格、干活方式、优先级、硬边界、思维链语言。
- 名字可配置：默认自称「阿喵」、称呼「好朋友」（不写死名字，换谁用都不会暴露称呼）；在设置页改两个输入框就行。
- 不注册任何工具、不写任何记忆、不发网络请求。
- 只读包内的 `persona.md`。

## 改称呼

装好后有两个入口，写的是同一份配置：

- **设置 → 阿喵**（`settings.section`）
- **插件 → dsh-neko-persona → 配置**（`plugins.bundle.config` / `plugins.row.config`）

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `userName` | `好朋友` | 插件怎么称呼你 |
| `assistantName` | `阿喵` | 猫娘叫什么 |

- 保存后**下一轮**就生效，不用重启：两个字段都是 volatile，Host 每次组装 system prompt 时用 `config.field.get()` 读活值。
- 表单走 DSH 的 configForms / configEditor，写进当前 profile 的 `cordis.patch.yml`，不手改文件。
- 「恢复默认」等于把这两个字段 unset 掉，回落到 schema 默认值。
- 想批量部署也可以用 `plugin_manager` 那一行插件的 `config` 写死名字（需要重启），设置页里会显示为当前值，可以再改回来。

## 适用范围

- 对所有**非 complete 人设**的预设生效（standard 就是）。
- 如果某个预设的人设用了 `complete: true`（比如 minimal），宿主只保留那一段，本插件的人设会被整段丢弃——这是 DSH 的设计，不是插件坏了。
- 子代理也会继承这段人设；不想要的话，可以给子代理单独指定 preset。
- 和 `~/.dsh/AGENTS.md` 是叠加关系，两边冲突时以 AGENTS.md 的显式指令为准。

## 装 / 卸

- 装：DeepSeek Harness 的插件市场里装本 bundle，或 `plugin_manager install_bundle` 指向本目录。装完刷新一次页面（Cmd+R），「设置」里才会出现「阿喵」。
- 卸：在插件市场里移除 `dsh-neko-persona`，重启后生效。

## 实现细节

- Host 入口：`index.js`，`inject = ["systemPrompt"]`，只调 `ctx.systemPrompt.section()`；`export const Config` 声明 `userName` / `assistantName`（volatile）与 `enabled`。
- section 名故意用自己的（不复用 `@deepseek-ai/dsh-persona` 的 `PERSONA_PREFIX_SECTION`），因为那个名字在全局挂载时会被部署人设占用并直接报错。
- order = `getSectionOrder("DEPLOYMENT_PERSONA_PREFIX") + 1`，保证排在部署 persona 后面、第一条工具指引前面。
- 人设文本在 `persona.md`，每次组装都重新读并渲染 `{{userName}}` / `{{assistantName}}`，所以改 `persona.md` 也是下一轮生效，不用重启。
- 名字会做一次清洗：去换行、去花括号、限 24 字，避免把模板标记带进 prompt。
- 浏览器入口：`client.js`，`window.__ModuleLoader__.load({id:"dsh-neko-persona"})`；`inject = ["slots","locale","configForms"]`，注册 `settings.section`、`plugins.bundle.config`、`plugins.row.config` 三个槽位，表单状态直接订阅 `configForms.get("dsh-neko-persona")`，保存调用 `controller.mutate([{op:"set",path:[...],value}], revision)`。
- 样式只用宿主主题 token（`--dsw-alias-*`、`--dsw-radius-*`），跟随亮/暗主题。
- 依赖：`@deepseek-ai/schemastery` 及 `cosmokit`、`@standard-schema/spec` 是从 DSH 安装包（app.asar）里复制出来的真实文件，放在本包 `node_modules/`。因为链接安装的 bundle 不在 profile 目录里，宿主对 `@deepseek-ai/*` 的解析映射到不了它，软链进 asar 又会卡在 ESM 的 realpath 上。DSH 升级后可用 `scripts/vendor-schema.cjs` 重新复制。

## 隐私

插件只读包内 `persona.md`。名字只进入 system prompt，并写进本机 profile 的配置文件；不落别的盘、不上传。
