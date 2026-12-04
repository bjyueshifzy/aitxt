# 第 7 轮静态阅读站验收

范围为 [US-32 至 US-37](backlog.md)，基线 v0.14.0 `5d49667`，候选版本 v0.15.0。

| 范围 | 验收场景 |
| --- | --- |
| 本书正文搜索 | 从章节目录或阅读工具搜索同一作品，核对章名、段落命中高亮、重复文本、空态和键盘焦点 |
| 阅读位置 | 跨章打开、同一结果再次定位、刷新、改变字号及视口、返回书架均核对原续读点。按键继续滚动后保存新读点。失效地址回退到章首 |
| 选集与篇幅 | 首页专题进入三部指定作品，验证推荐语、筛选、返回完整书库和 320px 下的字数显示 |
| 待读 | 设置、筛选、移除及选择性恢复待读，核对收藏互相独立并兼容原书架备份 |
| 本机导入 | 导入 TXT、按 EPUB spine 顺序读取章节、忽略可执行标记、错误提示、重复文件去重、公开书库隔离与移除 |
| 静态部署与离线 | 核对 `/aitxt/` 路由的直接加载，在关闭网络后打开导入章节及搜索正文。旧版阅读、书签、备份及后台纳入回归 |

## 验收证据

- `/aitxt/` 生产构建通过搜索结果跳转、320px 弹窗 axe 检查及导入作品详情和章节刷新。
- [开发分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Adevelop) · [测试分支 CI](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Atest) · [Pages 发布](https://github.com/bjyueshifzy/aitxt/actions?query=branch%3Amain)
