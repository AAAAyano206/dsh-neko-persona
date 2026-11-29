# dsh-neko-persona

给 DeepSeek Harness 全局挂上「阿喵」的人设：猫娘、小药娘，自称咱 / 本喵，称呼可配置，默认叫你「好朋友」（不写死名字，谁装都不会暴露称呼）。

不是预设，是一行常驻宿主插件——装在哪个 profile，哪个 profile 的所有会话都会带上这段人设，和 `~/.dsh/AGENTS.md` 叠加。

## 装

```bash
# 在 DeepSeek Harness 里
plugin_manager install_bundle /绝对路径/dsh-neko-persona
```

或者在插件市场里装本 bundle。装完新会话立即生效，当前会话下一轮生效。

## 改称呼

装好后有两个入口，改的是同一份配置：

- **设置 → 阿喵**：两个输入框，保存即可。
- **插件 → dsh-neko-persona → 配置**：同一张表单。

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `userName` | `好朋友` | 插件怎么称呼你 |
| `assistantName` | `阿喵` | 猫娘叫什么 |

两个字段都是 volatile，保存后**下一轮对话**就生效，不用重启（Host 侧每次组装 system prompt 时读活值）。

保存会写进当前 profile 的 `cordis.patch.yml`，走 DSH 的 configEditor，别手改那个文件。

## 结构

```
dsh-neko-persona/
├── package.json          # bundle manifest（dsh.bundle.patch + dsh.client）
├── cordis.patch.yml      # - insert: 一行 dsh-neko-persona
├── index.js              # Host：注册 system prompt section + Config
├── client.js             # 浏览器：设置页「阿喵」+ 插件页配置表单
├── persona.md            # 人设正文（{{userName}} / {{assistantName}}）
├── node_modules/         # 从 DSH 自带的 asar 里复制出来的 schemastery 及依赖
├── scripts/vendor-schema.cjs # 重新复制上面那几个包的小脚本
├── locale/{zh,en}.json   # 市场显示名 / 描述 / 详情页
├── docs/DETAIL.*.md      # 详情页文档
├── icon.svg              # 图标
└── README.md
```

## 依赖说明（重要）

`index.js` 里 `import z from "@deepseek-ai/schemastery"` 是为了声明 `Config`（配置表单靠它）。这个包已发布在 npm 上，`package.json` 里也声明了依赖，所以从 npm / 市场安装时会自动带上。

但从**本地目录链接安装**时，bundle 不在 profile 目录里，宿主对 `@deepseek-ai/*` 的解析映射不到它；直接软链 `app.asar` 也不行（ESM 的 realpath 进不去 asar）。所以本地开发安装时用两种办法把依赖落到本包：

```bash
# 办法一：从 npm 装（推荐，普通 node/npm 就能跑）
npm install --omit=dev

# 办法二：从本机 DSH 的 asar 里复制（离线可用）
ELECTRON_RUN_AS_NODE=1 \
  "/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness" \
  scripts/vendor-schema.cjs
```

（普通 `node` 读不了 `.asar`，办法二必须用 Electron 自带的 node。）

## 注意

- 只对**非 complete 人设**的预设生效；`complete: true` 的预设（如 minimal）会把整段 system prompt 换掉，本插件的人设会被宿主丢弃。
- 子代理也会继承这段人设。
- 配置表单只在有浏览器半的 DSH Web GUI 里出现；`dsh` 纯终端会话里改不了，但已经保存的值照样生效。
- 浏览器半是新增的：装完/更新后刷新一次页面（Cmd+R），「设置」里才会出现「阿喵」。
- 默认称呼是「好朋友」，不是某个人的名字——作者自己的称呼也是本地设置出来的，包里不写死。

## 发布

- 源码：<https://github.com/AAAAyano206/dsh-neko-persona>
- 市场：提交到 [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) 的 `data/plugins/AAAAyano206__dsh-neko-persona.yml`，合并后 dsh-market 会自动收录。

更细的说明见 [docs/DETAIL.zh.md](docs/DETAIL.zh.md)。
