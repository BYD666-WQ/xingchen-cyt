# 104401.com · 图卡与 banner 设计包

自有矢量素材，不含第三方图片、外站数据水印或第三方 logo。主色沿用站点绿，辅助红/金，浅色纸面。

## 文件

- `cards/01-shengxiao.svg` … `cards/12-quannian.svg`：12 张 234×250、圆角 5px 的图卡
- `banner.svg`：720×180 首页 banner（viewBox 等比缩放）
- `preview.html`：12 张一屏预览
- `preview-cards.png`：12 卡拼图截图
- `banner-preview.png`：banner 单独预览截图

## 图卡参数怎么传

每张 SVG 都有 4 个参数位，直接替换文本节点即可（保留 id、data-field 和样式属性）：

| 参数 | SVG id | 位置 | 建议长度 |
|---|---|---|---|
| 标题 | `#card-title` | 顶部小标题条 | 3–5 个汉字 |
| 主字 | `#card-main` | 中部大号主视觉 | 1–4 个字符（号码可 2 位） |
| 说明 | `#card-desc` | 底部一行说明 | ≤18 个汉字 |
| 期号 | `#card-issue` | 右下角期号角标 | ≤8 个字符 |

SVG 根节点同时带 `data-params="title,main,desc,issue"`，方便脚本定位。示例：

```html
<text id="card-title" data-field="title">生肖资料</text>
<text id="card-main" data-field="main">龙</text>
<text id="card-desc" data-field="desc">十二生肖 · 本期主肖</text>
<text id="card-issue" data-field="issue">第332期</text>
```

不要删除 `id`，否则批量替换脚本会找不到字段；主字超出长度会挤压底部说明，建议按上表控制。

## 12 张卡的默认参数

| # | 文件 | 标题 | 主字 | 说明 | 期号 |
|---|---|---|---|---|---|
| 01 | `cards/01-shengxiao.svg` | 生肖资料 | 龙 | 十二生肖 · 本期主肖 | 第332期 |
| 02 | `cards/02-bose.svg` | 波色资料 | 波 | 红波 / 蓝波 / 绿波 | 第332期 |
| 03 | `cards/03-weishu.svg` | 尾数资料 | 7 | 0–9 尾 · 本期看 7 尾 | 第332期 |
| 04 | `cards/04-wuxing.svg` | 五行资料 | 木 | 金木水火土 · 本期木旺 | 第332期 |
| 05 | `cards/05-heshu.svg` | 合数资料 | 合 | 两码相加 · 合数归档 | 第332期 |
| 06 | `cards/06-toushu.svg` | 头数资料 | 3头 | 0–9 头 · 本期主看 3 头 | 第332期 |
| 07 | `cards/07-haoma.svg` | 号码资料 | 08 | 特码 08 · 鼠 · 本期参考 | 第332期 |
| 08 | `cards/08-lishi.svg` | 历史开奖 | 332 | 近 30 期 · 数据归档 | 第332期 |
| 09 | `cards/09-gongshi.svg` | 公式资料 | Σ | 公平赔率 × 概率 = RTP | 第332期 |
| 10 | `cards/10-xuanji.svg` | 玄机资料 | 玄 | 第 332 期 · 一句玄机 | 第332期 |
| 11 | `cards/11-tuku.svg` | 图库资料 | 图 | 历史开奖图 · 12 张 | 第332期 |
| 12 | `cards/12-quannian.svg` | 全年资料 | 2026 | 全年开奖 · 资料归档 | 2026 全年 |

每张卡的装饰图形（生肖环、三色球、尾数格、五行环、合数公式块、头数刻度、号码轨道、历史柱、Σ、玄机波纹、图库框、全年月格）都是独立矢量，不只换文字。

## Banner 参数

`banner.svg` 720×180，viewBox 等比缩放；包含渐变底、网点/斜纹、生肖线描和两个标签位。

| 参数 | SVG id | 默认值 |
|---|---|---|
| 顶部小字 | `#banner-kicker` | 104401.COM / 开奖资料 |
| 站名 | `#banner-site` | 新香港开奖资料 |
| 副标题 | `#banner-sub` | 开奖结果 · 生肖资料 · 历史记录 |
| 标签 1 | `#banner-tag-1` | 开奖速报 |
| 标签 2 | `#banner-tag-2` | 资料大全 |

## 配色 / 规格

- 绿：`#1f7a4d` / `#2b8a5d`
- 红：`#c4483f`
- 金：`#b78b47`
- 墨：`#21352a`
- 纸：`#fbfdf8`
- 图卡：234×250，圆角 5px，纯 SVG，无外链
- Banner：720×180，纯 SVG，无外链
- 所有 SVG 可无损缩放；预览页以 234×250 原尺寸展示

## 预览

打开 `preview.html` 可一屏查看 12 张；`preview-cards.png` 为本次自检截图，`banner-preview.png` 为 banner 单图。所有图卡均为自有矢量素材，不含第三方图片、logo 或数据水印。
