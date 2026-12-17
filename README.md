# 计划转目标

计划评审卡新增「以目标模式执行」：点击后，插件会批准计划，并将该计划创建为持久目标。当前回合继续执行；本轮结束后，由目标续行机制自动推进，直到目标完成或需要人工处理。

## 功能与行为

- 默认最多执行 **50 轮**，可通过 `config.maxGoalRounds` 调整为其他正整数。
- 如果当前已有未完成目标（active、paused 或 blocked），插件不会替换旧目标，也不会批准这份计划。
- 原有的「同意执行」和「要求修改」保持不变，也不改变 DSH 的 Goal 行为。
- 如果目标创建成功但提交批准失败，会尝试清除刚创建的目标并提示。

## 使用

1. 在标准或 PTC 预设的会话里使用 `/plan` 进入计划模式，让 Agent 提交计划评审。
2. 在计划评审卡右上角点击「以目标模式执行」。
3. 插件会创建持久目标并提交批准答案，Agent 继续当前回合；本轮结束后由目标续行机制自动推进。

## 注意事项

- 目标续行仍由 DSH 的 Goal 机制控制；模型需要自行判断完成并标记目标，达到轮次上限会记录 blocker。
- 会话恢复或 fork 后，目标保持 active 但自动续行会停用，需要在目标栏或通过 `/goal resume` 手动恢复。
- 点击该按钮会立即批准当前计划，并可能持续消耗模型额度；只在确认计划内容后使用。

## 安装

在 DSH 的「插件 → 添加插件」中填入 `github:Kascox/dsh-toolkit-plan-goal`，或下载 [v0.1.0 安装包](https://github.com/Kascox/dsh-toolkit-plan-goal/releases/tag/v0.1.0) 后本地安装。DSH 桌面版和 CLI 均使用对应的插件添加入口；命令行示例：

```sh
dsh plugin --profile <profile> add github:Kascox/dsh-toolkit-plan-goal
```

启用后刷新界面。如存在同功能旧版，请勿同时启用。

## 兼容性与许可

- 适用版本：DSH 0.3.0-rc.2。
- 开源协议：MIT。
- 验证说明：已通过本地自动化测试；尚未在全新的 DSH 桌面配置中实际安装验收。
- 项目主页：https://github.com/Kascox/dsh-toolkit-plan-goal

## 从源码验证

包内已包含运行所需文件。需要从源码检查时，在包目录运行（Node.js 22+）：

```sh
npm install --workspaces=false --ignore-scripts
npm test
```
