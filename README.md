# 浮枕星海

个人博客 <https://fusionphoenix.org> 的源码。用 [Hexo](https://hexo.io) 生成，主题是 [Icarus](https://github.com/ppoffice/hexo-theme-icarus)，部署在 GitHub Pages，前面套了 Cloudflare。

## 分支

- `src`：源码，默认分支。推送到这里就会自动构建并发布。
- `page`：2026 年 12 月以前的旧发布方式留下的产物分支，已不再使用。

## 本地预览

```sh
npm ci
npm run server        # http://localhost:4000
```

文章网址里带日期，线上一直按 UTC 时区生成：中国时间早上 8 点前发的文章，网址日期会是前一天。想让本地网址和线上一致，就用 UTC 构建：`TZ=UTC npm run build`（PowerShell 里先执行 `$env:TZ='UTC'`）。

## 写文章

```sh
npx hexo new post <文件名>
```

文章在 `source/_posts/`。写完推到 `src` 即可。

## 外观定制在哪

主题装在 `node_modules` 里，不要直接改它。所有定制都在仓库里：

| 文件 | 管什么 |
|---|---|
| `_config.icarus.yml` | 主题配置：菜单、侧栏小部件、评论、统计、CDN |
| `_config.post.yml` / `_config.page.yml` | 文章页和独立页面的侧栏布局 |
| `styles/variables.styl` | 主题和 Bulma 的样式变量：紫色主色、衬线字体、卡片文字颜色、行内代码颜色、文章字号、页面断点 |
| `source/css/custom.styl` | 变量管不到的样式：行距、卡片悬停阴影、侧栏列表过渡 |
| `scripts/theme-style.js` | 让上面两个样式文件生效，并加载网页字体 |
| `scripts/cloudflare-web-analytics.js` | Cloudflare 访问统计 |
| `scripts/mastodon-verification.js` | Mastodon 个人资料里网站链接的验证（`rel="me"`） |

`source/img` 里的头像、Logo、分享预览图直接用主题约定的文件名（`avatar.png`、`logo.png`、`og_image.png` 等）。主题自带的同名示例图片已经在 `_config.yml` 的 `ignore` 里排除，不会再盖掉这里的图片。换图时注意尺寸：Logo 显示高度只有 28px，头像 128px，原图不用太大。

## 外部服务

- **评论**：[giscus](https://giscus.app)，评论存成本仓库的 GitHub Discussions（Announcements 分类），按页面标题对应。仓库上要一直装着 giscus App。改了文章标题，原来的评论就对不上了，需要到 Discussions 里把对应讨论的标题也改掉。
- **统计**：Google Analytics 4（`G-26RDFLGWGM`）、Cloudflare Web Analytics、不蒜子。
- **CDN**：JS/CSS 库和 Font Awesome 走 npmmirror（阿里的 npm 镜像，国内快）；npmmirror 不提供的几个包在 `providers.cdn_overrides` 里改走 jsDelivr 的 Gcore 节点。中文字体（朱雀仿宋等）也走 npmmirror；英文正文字体 Source Serif 4、代码字体 JetBrains Mono 走 Google Fonts，国内直连也快。
- **Cloudflare**：域名经 Cloudflare 代理到 GitHub Pages。缓存规则（Caching → Cache Rules）让 Cloudflare 把所有页面在边缘缓存 7 天，出错的响应不缓存；每次部署后 CI 会清空缓存，所以文章更新能马上看到。

## CI

`.github/workflows/pages.yml`：

- 推送到 `src`：构建 → 检查所有外部 JS/CSS 能否下载 → 发布到 GitHub Pages → 清空 Cloudflare 缓存。清缓存用的是仓库 Secret `CLOUDFLARE_PURGE_TOKEN`（只有清这个域名缓存的权限）和变量 `CLOUDFLARE_ZONE_ID`。
- Pull Request（包括 Dependabot 的）：只构建和检查，不发布。
- 每周一自动构建、检查一次，CDN 上的文件没了会让这次运行失败（GitHub 会发邮件）。

外部资源检查也可以在本地跑：`npm run build && npm run check-assets`。

## 依赖更新

Dependabot 每月提一次 PR：小版本更新合在一个 PR 里，大版本（比如主题升级）单独提。CI 通过的小版本 PR 一般可以直接合并；大版本要先在本地预览，确认外观没变再合并。
