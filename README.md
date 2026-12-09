# 舞团 Wiki

[浏览网站](https://dancewiki.github.io/) · [王妃档案](https://dancewiki.github.io/wangfei.html) · [分期目录](https://dancewiki.github.io/wangfei.html#releases) · [更新日志](updates.md)

本站由此仓库的 `main` 分支根目录直接发布到 GitHub Pages，不需要构建，也不跳转到旧站。

## 文件怎么找

| 文件 | 内容 |
| --- | --- |
| [`index.html`](index.html) | 首页、模特与舞团目录、搜索 |
| `group-*.html`、`group-issues.css` | 各舞团分期目录及共用样式 |
| [`wangfei.html`](wangfei.html) | 王妃档案：精选图集、艺名表、分期入口、舞团标签 |
| `wangfei-moli-*.html` | 魔丽舞社「千穗」分期页，如 [千穗 3 期](wangfei-moli-03.html) |
| `wangfei-jingwu-*.html` | 精舞社「嘉美」分期页，如 [嘉美 1 期](wangfei-jingwu-01.html) |
| [`wangfei-issues.css`](wangfei-issues.css)、[`wangfei-issues.js`](wangfei-issues.js) | 分期页共用样式、大图浏览 |
| `qiansui-preview-*.webp`、`wangfei-*.webp` | 档案页精选预览和头像；`qiansui-preview` 是现用图片的文件名前缀，不是旧网址 |
| [`updates.md`](updates.md) | 已上线的变更，按北京时间倒序记录 |

目前公开了王妃的 **22 个分期页、281 张分期预览图**。档案上方的精选图集独立维护，不等同于分期目录。

## 维护

- 纱姬分期页使用 shaji-两位编号.html；预览图按需从 shaji-previews-*.json 读取，54姬对应 RM允熙。
- Queen 的每期独立页面为 queen-三位编号.html，包括旧标 King8 Club 的记录；图片由 queen-previews-*.json 按需加载，期数顺序以 group-queen.html 为准。
- Muse522 预览由 `muse522-preview.html` 按需读取 `muse522-previews-*.json`，期数顺序以 `group-muse522.html` 为准。
- 更新首页「最近更新」时，在 `index.html` 的 `#recent-list` 保留 6 条最近公开且可直接打开的分期预览；不放改版日志。
- 新发布分期预览时，把标题、相对链接和舞团名同步到 `index.html` 的 `issuePreviews`，同一分期只收一次。只记录目录中已有独立预览页的期数。
- 修改舞团分期清单时，同步更新 `index.html` 中 `groupIssueCounts` 的对应数字，与舞团专页的实际条目数一致。
- 新增期数时，按 `wangfei-舞团缩写-两位期号.html` 命名，更新 `wangfei.html#releases` 的对应入口和图片数量。分期页里的预览图使用压缩版，保留发布内容本身，不放 Drive 原件、私有链接或临时下载文件。
- 保留已上线的页面地址。王妃档案只有 `/wangfei.html`，旧 `/qiansui.html` 已下线，不恢复跳转。
- 本地可在仓库根目录运行 `python3 -m http.server 8000` 预览。提交前查首页入口、分期返回、图集浏览，再补记 `updates.md`。提交后在 [Actions](https://github.com/dancewiki/dancewiki.github.io/actions) 检查 Pages 部署并打开公开站验证。

[原仓库与历史档案](https://github.com/Remu97/repo-20260507)
