# 第 2 轮验收与复盘

| 项目 | 记录 |
| --- | --- |
| 版本 | 卷间 v0.2.0 |
| 基线 | v0.1.3，`d171360` |
| 目标 | 独立保存每章的位置，并支持把书架数据迁移到另一浏览器 |
| 版本提升 | 功能 PR 合入 `develop`，`test` 对候选提交执行完整回归，`main` 从通过验证的提交快进。以 `v0.2.0` 标签追溯交付版本 |

## 验收与证据

| 需求与任务 | 验收结果 |
| --- | --- |
| R9 · US-07 · T11–T13 | 独立保存并恢复各章的位置，详情与阅读目录展示进度。两个标签页更新同一部作品的不同章节均保留。清除作品历史后，已排队的旧滚动写入不会恢复记录。验证 v1、v2 数据兼容与旧版收藏移除。 [逐章续读 PR](https://github.com/bjyueshifzy/aitxt/pull/2) · [52 项浏览器检查](https://github.com/bjyueshifzy/aitxt/actions/runs/47075088154) |
| R10 · US-08 · T14–T16 | 导出真实文件并在新浏览器会话恢复。确认前显示将合入的内容，保留较新的位置并应用备份排版。验证取消、损坏文件、未知版本、超大文件、写入失败与两个标签页并发恢复。 [书架备份 PR](https://github.com/bjyueshifzy/aitxt/pull/3) · [68 项浏览器检查](https://github.com/bjyueshifzy/aitxt/actions/runs/47075962088) |
| R1–R8 | 回归找书、搜索、详情、翻章、续读、收藏、历史和排版。覆盖 Chromium 桌面和手机视口、Firefox 桌面、WebKit 手机视口 |
| 视觉与键盘 | 核验 320、390、1440 px 下的备份预览、关闭焦点、恢复及夜读目录。修复窄视口夜读弹窗旁的浅色滚动条留白。 [阅读背景修复 PR](https://github.com/bjyueshifzy/aitxt/pull/4) · [CI](https://github.com/bjyueshifzy/aitxt/actions/runs/47076392197) |
| 全量数据迁移 | Chromium 与 Firefox 各从 320 px 会话保存并导出全部 6 部收藏和 18 章进度，在新的桌面会话恢复并刷新后逐章核对。两份备份均小于 4 KiB |

最终候选的构建和完整回归由 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) 记录。

## 决策与复盘

- 将旧版已记录的一章继续作为有效位置读取。升级后的各章独立保存，作品级历史从各章推导。旧版覆盖前已丢失的位置无法恢复。
- 恢复前先预览，多个记录一次写入。新位置、收藏和设置经由正常界面修改后，会优先于备份恢复的旧值。
- 备份合入的是当前书库可识别的作品和章节。读者可以从预览中看到哪些记录被跳过。
- 本地 4 worker 同时运行时出现一次 axe 超时。2 worker 定向复跑和 GitHub 完整检查通过。Cloud Chromium 使用系统版本，GitHub CI 执行项目定义的完整引擎矩阵。
- 本轮阶段、范围和风险见 [迭代计划](iteration-02.md)，后续候选项目见 [待办](backlog.md)。
