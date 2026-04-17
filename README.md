# Context Rollup

一个基于 Chrome Extension Manifest V3 的上下文压缩扩展，用来把超长 LLM 对话压缩成一张可复制、可继续发送给模型的 `Context Card`。

它的核心目标是：

- 减少长对话带来的上下文窗口压力
- 保留任务目标、关键事实、决策、限制条件等高价值信息
- 支持“最近 N 轮原文保留 + 更早历史自动摘要”
- 在 DOM 抓取不稳定时，支持“手动选中文本 -> 生成摘要”的回退流程

## 适用场景

- ChatGPT Web 长对话续聊
- Claude / Gemini 对话压缩后继续追问
- 任意页面中选中一段长文本，快速生成结构化上下文卡片
- 将旧对话浓缩后粘贴到新的 LLM 会话中

## 当前能力

- 支持从常见 LLM 网页中抓取对话型 DOM 内容
- 支持在 DOM 不稳定时回退为“选中文本摘要”
- 支持本地滚动摘要
- 支持保留最近 N 轮原文
- 支持可选的外部 API 摘要增强
- 支持本地存储会话和设置

## 目录结构

```text
compress_context_plug_in/
  manifest.json
  README.md
  background/
    service_worker.js
  content/
    content.js
  shared/
    summarizer.js
  popup/
    popup.html
    popup.js
    popup.css
  options/
    options.html
    options.js
```

## 安装步骤

### 1. 加载扩展

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions`
3. 打开右上角 `开发者模式`
4. 点击 `加载已解压的扩展程序`
5. 选择当前项目目录

加载成功后，你会在扩展列表中看到 `Context Rollup`。

### 2. 打开目标页面

建议先在这些页面中测试：

- `https://chatgpt.com/`
- `https://chat.openai.com/`
- `https://claude.ai/`
- `https://gemini.google.com/`

也可以在任意普通网页中使用“选中文本回退模式”。

## 实际操作步骤

### 用法一：抓取当前对话并生成 Context Card

1. 打开一个 LLM 对话页面
2. 点击浏览器工具栏中的 `Context Rollup`
3. 点击 `Capture Current Page`
4. 点击 `Generate Card`
5. 在下方文本框中查看生成结果
6. 点击 `Copy`，复制后粘贴到新的 LLM 对话中

### 用法二：选中文本后生成摘要

当页面 DOM 结构不稳定、或者不是标准聊天页面时：

1. 在网页中手动选中你要压缩的文本
2. 打开扩展弹窗
3. 点击 `Use Selection`
4. 再点击 `Generate Card`
5. 复制生成结果

### 用法三：调整摘要策略

在弹窗中可以直接调整：

- `Recent turns`：保留多少轮最近原文
- `Budget`：目标上下文预算，按 token 近似控制
- `Mode`：选择本地模式或 API 模式

### 用法四：配置全局设置

1. 打开弹窗
2. 点击 `Options`
3. 配置以下参数：
   - 默认上下文预算
   - 默认保留最近 N 轮
   - 默认摘要模式
   - 目标站点列表
   - 是否自动抓取 DOM 变化
   - API endpoint / model / key

## Context Card 结构说明

扩展输出的卡片结构如下：

```md
# Context Card
## Goal
当前任务目标，1-2 句

## Key Facts
- 关键事实

## Decisions
- 已确认决策

## Open Questions
- 尚未确认的问题

## Constraints
- 限制条件、边界条件、预算、规则

## Glossary / Entities
- 名词解释、实体、缩写、模块名

## Pinned Messages
- 被锁定、绝不压缩掉的重要原文

## Recent Turns (Verbatim)
- 最近 N 轮原文
```

这样的结构适合直接复制给 LLM，让模型快速恢复上下文。

## 技术要点

### 1. Manifest V3 架构

本项目采用标准 MV3 结构：

- `manifest.json`
  - 声明扩展权限
  - 注册 popup、options page、content script、service worker
- `background/service_worker.js`
  - 负责状态存储、摘要编排、消息合并、Context Card 生成
- `content/content.js`
  - 负责从网页 DOM 中提取消息
  - 监听页面变化并自动抓取
- `shared/summarizer.js`
  - 负责滚动摘要、卡片格式化、外部 API 摘要接口
- `popup/*`
  - 负责用户主操作入口
- `options/*`
  - 负责全局设置和 API 配置

### 2. DOM 抓取策略

优先使用站点适配的 DOM 选择器抓取聊天消息，例如：

- ChatGPT
- Claude
- Gemini

如果特定站点 DOM 结构变化，当前实现会退回到：

- 用户手动选中的文本
- 页面上的通用消息块选择器

这是一种更稳的产品策略：

- 优先自动化
- 失败时提供手动回退

### 3. 滚动摘要算法

摘要并不是每次都全量重算，而是做“增量压缩”：

1. 取出完整消息列表
2. 保留最后 `N` 轮原文
3. 被 `pin` 的消息永远不进入摘要压缩
4. 仅对“更早历史且尚未处理的新消息”做摘要提取
5. 将结果写入以下结构：
   - `goal`
   - `keyFacts`
   - `decisions`
   - `openQuestions`
   - `constraints`
   - `glossary`
6. 根据预算裁剪摘要体积

这样做的好处：

- 性能更稳
- 不需要每次处理整段长对话
- 更适合超长聊天持续滚动更新

### 4. 两种摘要模式

#### 本地模式 Local

特点：

- 默认模式
- 不依赖外部服务
- 更隐私
- 主要基于规则做保守式抽取摘要

适合：

- 隐私要求高
- 只需要一个稳定、便宜、无网络依赖的 MVP

#### API 模式

特点：

- 通过用户自行配置的模型接口做抽象摘要
- 需要用户自己填写 `endpoint / model / key`
- 失败时自动回退到本地模式

适合：

- 希望摘要更短、更自然
- 允许把上下文发送给外部模型

### 5. 质量控制原则

摘要模块遵循这几个原则：

- 不编造原对话中不存在的信息
- 对不确定项做明确标记
- 人名、数字、约束条件尽量保留原文
- 最近 N 轮直接保留 verbatim，不进行抽象重写

这是 LLM 上下文压缩里非常重要的一点：

- 宁可保守
- 不要“看起来更流畅但失真”

### 6. 存储设计

当前使用 `chrome.storage.local`：

- `settings`
  - 全局设置
- `sessions`
  - 按页面保存抓取结果、摘要状态、最近生成的卡片

这样做的原因：

- 聊天内容通常较大，不适合优先放到 `sync`
- 本地存储更直接，也更符合隐私预期

后续如果要增强，可以只把轻量设置同步到 `chrome.storage.sync`，而把长对话正文继续留在本地。

### 7. 安全与隐私

默认设计原则是“本地优先”：

- 默认不调用外部 API
- 只有用户主动配置 API 模式时才会出网
- API Key 存在本地扩展存储中
- 后续建议增加更强的敏感信息脱敏逻辑

如果你要把它做成正式产品，建议后续补上：

- 对 email / token / key / bearer / cookie 模式的脱敏
- 用户确认弹窗
- 站点白名单
- 导出前审查

## 当前 MVP 限制

当前版本是一个“可运行骨架”，适合验证方向，但还不是完整产品。现在的限制主要包括：

- 还没有真正做侧边栏 UI
- 还没有在 UI 中完整暴露 pin / unpin 操作
- 对不同网站的 DOM 适配仍需继续增强
- 本地摘要目前是规则型抽取，不是高级语义压缩
- 还没有完善的异常提示和批量测试体系

## 推荐的下一步增强

如果你准备继续做，我建议下一步优先级如下：

1. 增加 sidebar，显示消息列表、摘要结果、pin 状态
2. 增加手动编辑 Context Card 的能力
3. 增加导出格式：Markdown / JSON / Clipboard
4. 为 ChatGPT / Claude / Gemini 分别做更稳的 site adapter
5. 增加敏感信息脱敏
6. 增加 token 估算与预算可视化
7. 增加多会话管理与搜索

## 开发调试建议

修改代码后：

1. 回到 `chrome://extensions`
2. 在 `Context Rollup` 卡片上点击刷新按钮
3. 回到目标网页重新测试

如果内容脚本没有生效：

- 检查当前网页是否匹配扩展权限
- 检查控制台是否有脚本报错
- 尝试刷新目标页面
- 尝试使用“选中文本 -> Use Selection”的回退流程

## 总结

这个项目的设计重点不是“做一个普通摘要器”，而是做一个真正适合 LLM 连续工作流的上下文压缩工具：

- 既能自动抓取
- 又有人工回退
- 既支持本地隐私模式
- 又支持可选的外部增强
- 既压缩历史
- 又保留最近原文

如果你愿意，我下一步可以继续直接帮你把 `README` 里的内容同步到扩展 UI 文案里，让弹窗和选项页也变成中文。  
