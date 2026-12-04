# 管理入口与作品目录验收

范围为 [R25](admin-prd.md) 与 [US-22](backlog.md)，基线 v0.9.0 `4f77657`，交付版本 v0.10.0。

1. 前台页脚「站点管理」进入 `/admin`，管理页可返回阅读站。
2. 管理页使用已发布书目及章节数。按书名、作者或作品标识筛选，清空后恢复完整目录。可从作品行进入前台详情。
3. 根路径和 `/aitxt/` 发布路径可直接访问并刷新管理页。320px 视口保持可读，入口和筛选可用键盘操作。
4. 管理页独立加载，目录读取独立于读者本地存储。通过前台全量回归后再发布。

## 验收证据

- 本地 Chromium 桌面、Chromium 手机视口和 Firefox 共通过 93 项回归，包含 6 项管理端检查。通过 320px 布局、键盘焦点、axe 检查、筛选及禁用本地存储后的独立访问。
- 生产构建生成 `dist/admin/index.html`。在 `/aitxt/admin/` 直接访问、刷新并返回阅读站均通过，管理组件加载来源为 `/aitxt/assets/`。
- 四个配置的完整回归和 WebKit 结果按同一提交在 [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) 和 [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) 核对。
