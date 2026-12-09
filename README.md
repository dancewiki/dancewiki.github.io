# 舞团 Wiki

[公开站点](https://dancewiki.github.io/) · [王妃档案](model.html?id=wangfei) · [更新日志](updates.md)

纯静态中文舞团档案。GitHub Pages 的发布源是 `main` 分支根目录，直接提供 HTML、CSS、JavaScript、JSON 和图片。无需 Node、Webpack、Jekyll 或其他构建步骤。请用 HTTP 预览；直接双击打开 `file://` 无法读取模块与 JSON。

## 页面与数据

| 路径 | 用途 |
| --- | --- |
| `index.html` | 首页：最近 10 期（5 列 × 2 行）、即时搜索、舞团目录、模特入口 |
| `group.html?id=shaji` | 舞团目录，支持按艺名或期号筛选 |
| `issue.html?g=shaji&id=56` | 分期图集、大图灯箱、相邻分期 |
| `model.html?id=wangfei` | 模特档案、精选轮播、跨团艺名、已公开分期 |
| `assets/css/site.css` | 深色玫粉主题、站点布局和骨架屏 |
| `assets/js/` | `data.js` 读取与关联、`app.js` 渲染、`gallery.js` 图集交互 |
| `data/groups.json` | 舞团 ID、名称、简介、同数量时的排序 |
| `data/issues/<group-id>.json` | 每团的有序分期数组和公开图片路径 |
| `data/models.json` | 模特资料、各团艺名、头像与精选图 |
| `images/<group-id>/<issue-id>/`、`images/models/<model-id>/` | 公开静态图片 |

舞团按记录数由多至少排列，同数量按 `order`。目录计入仅有资料、尚无图的期数；这类记录不会进入首页搜索或最近更新。最近更新按公开图集的 `publishedAt` 取前 10 条，迁移前未记录发布时间的旧图集使用一次性 `legacyReleaseOrder` 保留原顺序。首页搜索、统计和相邻导航均直接由源数据推导，无需额外搜索索引。舞团或模特入口的翻期顺序随对应目录数据变化，不跨越无图条目。旧 `wangfei.html` 保留到新档案的跳转；其余旧的重复页面已在本分支清除。

## 日常维护

1. **新增舞团**：在 `data/groups.json` 加入 `id`、`name`、`description`、`order`，并创建 `data/issues/<id>.json`（没有期数就填 `[]`）。舞团 ID 用小写英数字和连字符。无需改首页。
2. **新增分期**：只在对应的 `data/issues/<group-id>.json` 增一项，插在预期的翻期位置。只有目录没有图时可先写 `id`、`title`，不写 `images`。要公开图集，把已获准公开的预览文件放到 `images/<group-id>/<issue-id>/`，填入图片路径、宽高和实际公开时间。分期 ID 在团内唯一、区分大小写，发布后不要改；`001` 和 `1` 是不同 ID。不要存 Drive 私有链接、签名下载地址或原件。
3. **新增模特**：在 `data/models.json` 加入档案与 `aliases`，头像和精选图放 `images/models/<model-id>/`。分期可通过 `artist` 与该团唯一、完全匹配的艺名自动关联；重名或需要人工核对时写 `model` 为已确认的模特 ID，且该舞团需出现在档案的艺名表里。模特页反查分期，跨团不重复录入期数。精选图的关联分期可填 `issue: {"group":"...","issue":"..."}`。

分期示例（示意，不是已发布内容）：

```json
{
  "id": "example-01",
  "title": "艺名 1 期",
  "artist": "艺名",
  "publishedAt": "2026-12-09T20:00:00+08:00",
  "images": [{"src":"images/example/example-01/001.webp","width":480,"height":640}]
}
```

可选字段：`label` 覆盖目录显示名（不影响图集标题）；`keywords` 加入搜索用的旧名或简写；图片的 `alt` 覆盖自动描述。模特档案最小结构：`{"id":"example","name":"示例","aliases":[{"group":"example","name":"艺名"}]}`。可加 `portrait`，与分期图片同格式；`featured` 每项含 `image`、`caption`，以及可选的 `issue`；`tagOrder` 用于声明页脚标签顺序。

## 本地验证

```sh
python3 tests/verify_data.py
python3 -m http.server 8000
```

打开 <http://localhost:8000/>，检查首页搜索、舞团筛选、分期翻图与空白关闭，以及模特档案的来回跳转。可选端到端回归需要 Python Playwright 和 Chromium（仅用于测试，部署不需要）：`python3 tests/browser_smoke.py`。在更新 `updates.md` 后，先提分支审查，再部署到 Pages；合并后到 [GitHub Actions](https://github.com/dancewiki/dancewiki.github.io/actions) 查看部署状态。
