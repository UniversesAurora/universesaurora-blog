# 浮枕星海

个人博客 <https://fusionphoenix.org> 的源码。用 [Astro](https://astro.build) 生成，外观是自己设计的，部署在 Cloudflare Workers。

## 分支

- `src`：源码，默认分支。推送到这里就会自动构建并发布。
- `redesign`：预览分支，推送后发布到 <https://next.fusionphoenix.org>。
- `page`：旧版 Hexo 网站留下的产物分支，已不再使用。

## 本地预览

```sh
npm install
npm run dev           # http://localhost:4321
npm run build         # 构建到 dist/
```

## 写文章

文章放在 `src/content/posts/<网址名>/index.md`，图片放在同一个文件夹里。公式、脚注、提示框、代码块标记等写法见 [AGENTS.md](AGENTS.md)。

## 代码在哪

| 位置 | 管什么 |
|---|---|
| `src/pages/`、`src/layouts/`、`src/components/` | 各个页面和页面框架 |
| `src/styles/base.css` | 全部样式 |
| `src/lib/palette.ts` | 配色 |
| `src/lib/markdown/` | Markdown 扩展：小节编号、提示框、图注、旁注、公式、代码块 |
| `src/lib/fonts/` | 字体下载和按页裁剪 |
| `src/lib/og.ts` | 分享卡片图片 |

## 用到的服务

- 托管：Cloudflare Workers
- 评论：[giscus](https://giscus.app)，存在本仓库的 GitHub Discussions 里
- 统计：Cloudflare Web Analytics
- 搜索：[Pagefind](https://pagefind.app)，构建时生成索引

字体（Source Serif 4、朱雀仿宋、思源宋体、Roboto Mono、霞鹭文楷 Mono、STIX Two Math）都自托管，不用 CDN。

## CI

`.github/workflows/deploy.yml`：推送到 `src` 或 `redesign` 时构建并部署；Pull Request 只构建。

维护约定见 [AGENTS.md](AGENTS.md)，设计决策见 [DESIGN.md](DESIGN.md)。
