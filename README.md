# OpenCode 桌面版 AI 娘皮肤

在 OpenCode Desktop 的聊天输入框切换模型，右下角的角色立绘也会随之更换。四个角色对应 GPT、Claude、DeepSeek 和 Gemini，同一家族共用一个角色。立绘会随聊天面板缩放，正文和输入框为角色留出空间，聊天背景沿用当前主题。

**已在 Windows 上验证 OpenCode Desktop 2.3.2。** 这是第三方桌面 GUI 插件。

[下载 v0.2.2 安装包](https://github.com/yfcyy889-ops/opencode-ai-skin/releases/download/v0.2.2/model-girls-desktop-skin-0.2.2.zip) · [版本记录](https://github.com/yfcyy889-ops/opencode-ai-skin/releases)

## 实机效果

![Windows 上的 OpenCode Desktop 实机裁图，左侧是 GPT 白龙娘，右侧是 Claude 持书少女](./qa/desktop-switch.png)

上图来自 OpenCode Desktop 2.3.2 切换 GPT → Claude 时截取的聊天区右下角。GPT 使用了仅用于选模的测试条目，测试全程没有发送消息。[实机验证记录](./qa/desktop-2.3.2-skin-0.2.2.json)

<details>
<summary>查看完整聊天区布局（离线预览）</summary>

![离线预览中的 OpenCode 深色聊天界面，Claude 立绘位于正文和输入框右侧](./preview.png)

</details>

## 角色图鉴

| GPT | Claude | DeepSeek | Gemini |
| :---: | :---: | :---: | :---: |
| <img src="./assets/portraits/gpt.webp" alt="GPT 立绘" width="108"> | <img src="./assets/portraits/claude.webp" alt="Claude 立绘" width="108"> | <img src="./assets/portraits/deepseek.webp" alt="DeepSeek 立绘" width="108"> | <img src="./assets/portraits/gemini.webp" alt="Gemini 立绘" width="108"> |

四张立绘随安装包附带，可离线显示。未识别的模型、未选模型和不再可用的草稿模型会显示默认聊天背景。

## Windows 安装

1. 下载 `model-girls-desktop-skin-0.2.2.zip`。[v0.2.2 下载页](https://github.com/yfcyy889-ops/opencode-ai-skin/releases/tag/v0.2.2)
2. 在资源管理器打开 `%USERPROFILE%\.config\opencode\plugins\`。如果还没有 `plugins` 文件夹，先创建它。把 ZIP 内的 `model-girls-desktop-skin` 文件夹解压到这个位置。
3. 打开 OpenCode Desktop。如果它已在运行，退出后重新打开。在聊天输入框里选择 GPT、Claude、DeepSeek 或 Gemini，就能看到对应的立绘。

解压后的目录结构如下。

```text
%USERPROFILE%\.config\opencode\plugins\
└── model-girls-desktop-skin\
    ├── package.json
    └── dist\
        └── gui-experimental.cjs
```

**关闭皮肤**可在 OpenCode Desktop 的「设置 → 扩展 → 插件」里关闭 `model-girls-desktop-skin`。

**立绘没出现**时，先确认插件已开启、解压目录没有多套一层，并在聊天中试选一个可用的受支持模型。自定义模型别名可能无法识别。插件依赖实验性桌面 GUI 接口，其他系统及桌面版本的兼容性有待验证。[OpenCode GUI 插件文档](https://opencode.ai/docs/build/plugins/gui)

## 从源码构建

安装 Node.js 后，在仓库根目录运行以下命令。`npm test` 会先构建，再验证模型识别、界面行为和产物。

```sh
npm test
```

单独构建可运行 `npm run build`，输出为 `dist/gui-experimental.cjs`。
