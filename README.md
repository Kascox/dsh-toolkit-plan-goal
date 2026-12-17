# 计划转目标模式

给 DSH 的计划评审卡加一个 **「以目标模式执行」** 动作。

## 用法

1. 在标准或 PTC 预设的会话里用 `/plan` 进入计划模式，让 agent 写计划并通过 `exit_plan_mode` 提交评审。
2. 计划评审卡右上角（「查看全文」旁）出现 **「以目标模式执行」**。
3. 点击后：
   - 以当前待审计划创建并启用一个持久 goal（目标正文包含标题和完整计划，轮次上限默认 50）；
   - 提交与「同意执行」相同的批准答案，退出计划模式；
   - agent 继续执行计划，本轮结束后由 goal 续行驱动器自动继续，直到目标被标记完成或需要人工处理。

原来的「要求修改」和「同意执行」保持不变：点它们仍是普通计划评审，不会创建 goal。

## 行为与限制

- 只在出现计划评审卡的会话里增加按钮；不会改写 `exit_plan_mode` 工具、计划状态或 goal 子系统。
- 如果当前会话已有一个未完成的目标（active、paused 或 blocked），创建会失败并内联提示，不会替换或清除旧目标；也不会批准计划。
- 如果 goal 创建成功但提交批准失败，会尝试清除刚创建的目标并提示。
- goal 默认最多执行 50 轮（低于 DSH 默认的 256），避免判断失误时持续消耗额度；可在该插件 Loader 行的 `config.maxGoalRounds` 中改成其他正整数。会话恢复或 fork 后，目标保持 active 但续行被停用，需要在目标栏或 `/goal resume` 手动恢复——这是 DSH goal 的安全语义。
- 目标模式下仍需模型自行判断完成并调用 `update_goal` 标记完成；达到轮次上限时驱动器会记录 blocker。
- 需要 DSH 0.3.0-rc.2 的 `conversation.plan-review.actions` 槽和 `remote.goals.create`。

## 停用

在插件管理里停用或移除本 bundle，计划评审卡即恢复原样；本插件不保存任何额外状态。

## GitHub 安装 · DSH 0.3.0-rc.2

在插件页添加 `github:Kascox/dsh-toolkit-plan-goal`，启用后刷新。也可下载 [v0.1.0 安装包](https://github.com/Kascox/dsh-toolkit-plan-goal/releases/tag/v0.1.0)。请勿与同功能旧版同时启用。

命令行：`dsh plugin --profile <profile> add github:Kascox/dsh-toolkit-plan-goal`。

MIT License · 社区插件，非官方出品。
