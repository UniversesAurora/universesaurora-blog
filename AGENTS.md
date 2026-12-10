# 维护说明

给维护这个博客的人和编程助手看的约定。面向访客的介绍见 `README.md`。

## redesign 分支

这个分支把博客重建成 Astro 网站，目标和决策见 `DESIGN.md`，动手前先读它；确认了新的决策就更新进去。

- `npm install`，`npm run dev` 本地预览，`npm run build` 构建到 `dist/`。编程助手启动预览用 `npx astro dev --background`，用 `npx astro dev stop` 停止。字体裁剪、旧网址跳转只在构建时做，要看最终效果用 `npm run build` 再 `npx astro preview`。
- 第一次构建会下载字体（约 35 MB）到 `node_modules/.cache/site-fonts/`；换字体版本时改 `src/lib/fonts/sources.ts` 里的地址和 SHA-256。
- 文章放 `src/content/posts/<网址名>/index.md`，图片放同一文件夹，用 `./图片.webp` 引用，替代文字会成为图注。头信息写 `title`、`date`、`tags`（第一个标签显示在标题上方），可选 `updated`、`description`、`draft`；从旧站迁来的文章还有 `legacy`（旧网址，用来生成 301 跳转）。正文标题从 `##` 开始；提示框写 `:::note[标题]` / `:::warning[标题]`，结尾 `:::`。
- Astro 会缓存渲染好的文章，只改 `src/lib/markdown/` 里的插件不会让缓存失效：改完先删 `node_modules/.astro/data-store.json` 再构建（CI 每次都是全新构建，不受影响）。
- 测试页 `src/content/posts/style-test/` 是草稿（`draft: true`）：草稿只在本地和预览站生成页面，不进列表、订阅、站点地图和搜索。改了正文样式，用它把所有元素看一遍。
- `src/lib/fonts/collect.ts` 里哪些元素用半粗字体，要和 `src/styles/base.css` 一致，否则裁剪会漏字。页面脚本写出来的文字（按钮文字等）要加进 `collect.ts` 的 `SCRIPT_TEXT`。裁剪只看得到网页里的文字和 `placeholder`/`value` 属性：用 CSS 换字体的地方（比如 `::first-letter` 首字下沉，靠 `has-initial` 类标出）也要让 `collect.ts` 知道。
- Hexo 的配置、脚本、样式和旧站素材（`source/`）已从这个分支删掉，`src` 上还有。
- 部署（`.github/workflows/deploy.yml`，Cloudflare Workers，配置在 `wrangler.jsonc`）：推送本分支会部署到预览站 `next.fusionphoenix.org`；推送 `src` 部署正式站。用到仓库 Secret `CLOUDFLARE_WORKERS_TOKEN` 和变量 `CLOUDFLARE_ACCOUNT_ID`。上线步骤见 `DESIGN.md`。
- 下面各节是旧 Hexo 站的约定，迁移完成后按新网站重写；其中写文章、加载速度、Cloudflare 的要求仍然适用。

## 构建和检查

- `npm ci`，然后 `npm run server` 本地预览，`npm run build` 构建到 `public/`。
- 文章网址带日期，CI 按 UTC 生成。要让本地网址和线上一致，用 UTC 构建：`TZ=UTC npm run build`（PowerShell 先执行 `$env:TZ='UTC'`）。
- `npm run build && npm run check-assets` 检查页面引用的外部 JS/CSS 都能下载。
- 推送到 `src` 就会发布，不要把临时测试的提交推到 `src`。要在线上做实验，用临时分支，用完删掉分支和它的 Actions 运行记录。

## 主题和定制

- 主题 Icarus 装在 `node_modules`，不要改它。定制放在 `_config*.yml`、`styles/variables.styl`、`source/css/custom.styl` 和 `scripts/`；`scripts/` 里每个文件开头写明它做什么、为什么。
- 主题自带的示例图片在 `_config.yml` 的 `ignore` 里排除了，否则会盖掉 `source/img` 里的同名图片（`avatar.png`、`logo.png`、`og_image.png` 等）。

## 写文章

- 图片都放本站，用 WebP，不用图床和外站图片。文章里的图片放 `source/img/posts/<文章文件名>/`；封面放 `source/img/covers/<文件名>.webp`（宽不超过 1280），缩略图放 `source/img/thumbs/<文件名>.webp`（192×192），没有专门封面就用 `default.webp`（新建文章的模板已经填好）。侧栏的小图会把原图整张下载下来，所以缩略图要单独做小图。Logo 显示高度 28px，头像 128px，原图不用太大。
- MathJax 全站关闭，有公式的文章在头信息里写 `plugins:` / `mathjax: true`，只有这篇加载。
- 评论（giscus）按页面标题对应仓库 Discussions 里的讨论（Announcements 分类）。改了文章标题，要把对应讨论的标题也改掉。仓库上要一直装着 giscus App。

## 加载速度

读者主要在国内，手机和平板上的浏览器很多是 Safari 内核（iPhone、iPad 上的浏览器都是）。新加的东西不要拖慢首屏：

- 网页字体的样式表用 `media="print" onload="this.media='all'"` 异步加载（见 `scripts/theme-style.js`）。Safari 会一直白屏，等可见文字用到的网络字体下载完，网络慢时能白屏十几秒。
- 统计、计数之类的第三方脚本加进 `scripts/load-late.js`，等页面加载完再请求。
- 只在部分页面用到的插件样式表，按 `scripts/async-plugin-css.js` 的办法异步加载。
- CDN 优先 npmmirror（国内快）；npmmirror 没有的包在 `_config.icarus.yml` 的 `providers.cdn_overrides` 里改走 jsDelivr 的 Gcore 节点。
- 不再维护的前端组件不要用，能关掉就关掉（比如已去掉的 cookieconsent 提示框）。
- 测国内访问速度和第三方服务能不能用时，要用不经过代理、也不拦截统计类域名的网络，否则结果不准。

## Cloudflare

- 域名经 Cloudflare 代理到 GitHub Pages。有一条缓存规则让 Cloudflare 把所有页面在边缘缓存 7 天（出错的响应不缓存）。CI 每次部署后清空缓存，用的是仓库 Secret `CLOUDFLARE_PURGE_TOKEN`（只能清缓存）和变量 `CLOUDFLARE_ZONE_ID`。
- Web Analytics 的统计脚本由 `scripts/cloudflare-web-analytics.js` 插入。Cloudflare 自己的自动插入（区域设置 `rum`）要保持关闭：开着时它插入的脚本往本站 `/cdn-cgi/rum` 上报，返回 404，还会让仓库这份不再上报。用 curl 默认请求头看不到 Cloudflare 插入的脚本，要带浏览器的 `Accept: text/html` 才看得到。

## 依赖更新

Dependabot 每月提 PR：小版本合在一个 PR 里，CI 通过就可以合并；大版本（比如主题升级）单独提，先本地预览，确认外观没变再合并。

页面从 CDN 加载的库版本大多由主题决定，Dependabot 管不到。`_config.icarus.yml` 的 `providers.cdn_overrides` 里给 highlight.js、jQuery、pace-js 指定了比主题更新的版本，升级主题或定期检查时，用 `npm view <包名> version` 看有没有新版本，改了之后在浏览器里试一遍代码高亮、复制、折叠、图片放大、搜索和返回顶部。
