# 维护说明

给维护这个博客的人和编程助手看的约定。面向访客的介绍见 `README.md`，设计目标和各项决策见 `DESIGN.md`：动手改外观或功能前先读它，确认了新的决策就更新进去。

## 分支和发布

- `src`：默认分支，推送就会发布正式站 <https://fusionphoenix.org>。日常改动（样式、修正、小功能）在本地构建、检查过后直接提交到 `src` 推送发布，不用先上预览站，也不用再问要不要发布。不要把临时测试的提交推到 `src`。
- `redesign`：预览分支，推送会发布到 <https://next.fusionphoenix.org>（不进搜索引擎，草稿也会生成）。只在需要线上预览时用：看草稿文章，或者大的改版、大版本升级。用之前先把它快进到 `src`，看完没问题再把 `src` 快进到它。
- 两个分支整合只用 rebase 或快进，不用 merge。
- 部署（`.github/workflows/deploy.yml`）：CI 构建后用 wrangler 部署到 Cloudflare Workers，配置在 `wrangler.jsonc`。用到仓库 Secret `CLOUDFLARE_WORKERS_TOKEN` 和变量 `CLOUDFLARE_ACCOUNT_ID`。Pull Request 只构建不部署。
- `page` 分支是旧 GitHub Pages 留下的产物，已不再使用；GitHub Pages 已关闭。

## 构建和预览

- `npm install`，`npm run dev` 本地预览，`npm run build` 构建到 `dist/`。编程助手启动预览用 `npx astro dev --background`，用 `npx astro dev stop` 停止。字体裁剪、旧网址跳转只在构建时做，要看最终效果用 `npm run build` 再 `npx astro preview`。
- `PREVIEW=1 npm run build` 构建预览站版本：加 noindex，并生成草稿。
- 外部内容检查（`scripts/check-external.ts`）：外站图片、视频、推文、YouTube、字体来源、第三方脚本，哪个取不到或者没了都要有人看见，不能悄悄退回去。`npm run build` 最后会自动查一遍，有问题就在末尾用感叹号框出来（不让构建失败）：构建完要看这一段，有问题就去修。GitHub 上是单独的工作流 External content（`.github/workflows/external.yml`）：每次推送到 `src` 和每周一各跑一次，连草稿一起查，有问题就标失败，GitHub 会发邮件；它不影响发布。推送后除了 Deploy 也要看它的结果。确认就是没了、不打算改的，加进脚本里的 `KNOWN`。以后再加从外站取的东西，构建时请求用 `src/lib/remote.ts` 的 `get`（有超时和重试），并让这个检查能看到它。
- 第一次构建会下载字体（约 65 MB）到 `node_modules/.cache/site-fonts/`；换字体版本时改 `src/lib/fonts/sources.ts` 里的地址和 SHA-256。
- 颜色只在 `src/lib/palette.ts` 里改：页面样式、分享卡片、评论区主题和浏览器顶栏颜色都从这里取，`base.css` 里只用变量。
- Astro 会缓存渲染好的文章，只改 `src/lib/markdown/` 里的插件或 Shiki 配色不会让缓存失效：改完先停掉开发服务器（它退出时会把缓存写回去），再删 `.astro/data-store.json` 和 `node_modules/.astro/data-store.json`（构建用的是后一个），再构建或启动（CI 每次都是全新构建，不受影响）。

## 写文章

- 文章放 `src/content/posts/<网址名>/index.md`，网址是 `/posts/<网址名>/`。图片放同一文件夹，用 WebP，用 `./图片.webp` 引用，替代文字会成为图注。也可以直接写外站图片的地址：页面上就从那个地址加载（原样，不压缩），滚到附近才加载，构建时只读文件开头取尺寸和拍摄参数。
- 授权（2026-12-12，用户定）：文字 CC BY-NC-SA 4.0，作者自己拍的照片和视频 CC BY-NC-ND 4.0，作者自己写的代码片段 MIT，写在 `src/lib/site.ts`，关于页「授权」一节是完整说明，文末只列出这篇有的（有带相机 EXIF 的照片才写照片，截图、示意图跟文字一样；文章文件夹里有视频才写视频，外站的不算；有代码块才写代码）。别人的作品不适用这些协议，要注明出处：别人的图片在图片地址后面用引号写，`![说明](图 "图：作者，CC BY 4.0 https://来源")`，显示在图注下面一行，末尾的链接变成「来源」，看图器里也有；别人的代码在代码块前后的正文里写明出自哪个项目、什么协议（文件路径可以写在 `title=` 里）。
- 照片的拍摄参数（相机、镜头、焦距、光圈、快门、感光度、拍摄时间）构建时从 EXIF 读出来（`src/lib/markdown/exif.ts`），显示在单张照片的图注下面和看图器里；拍摄地点不显示。文章里显示的是构建时压缩的副本，点开看图器看的是原文件：构建时原样复制到 `/originals/<网址名>/`（`src/lib/originals.ts`），EXIF 全都在。
- 画廊：`> [!gallery] 图注` 下面每行一张 `> ![说明](./照片.webp)`，空一行 `>` 换一排。每排照片按比例排成同样高度、铺满一行；一排太长时页面脚本把它拆成几行，选各行高度最合适的拆法，不会剩一张单独一行。文章里所有图片（画廊和单张）点开都是全屏看图器，可以左右翻遍整篇的图、双指或双击放大。
- 推文、YouTube 视频、视频文件也用图片的写法单独占一行：`![说明](https://x.com/用户/status/编号)`、`![说明](https://www.youtube.com/watch?v=编号)`（`youtu.be`、`?t=90` 开始时间也认）、`![说明](./片段.mp4)` 或外站的视频地址。构建时只取推文和视频的文字信息（需要能连到 X 和 YouTube），图片和视频由读者的浏览器直接从原站加载，不存到本站。本地视频原样发布，Workers 上单个文件不能超过 25 MiB。说明在 `src/lib/markdown/embeds.ts` 开头。推文突然全都变成 X 自己的嵌入样式、构建日志里有 `refused with 403`，就是 X 又改了接口：看 [react-tweet](https://github.com/vercel/react-tweet) 怎么改的，照着更新那个文件里的 `signature`。
- 头信息写 `title`、`date`、`category`（一篇一个分类，显示在标题上方，后面跟着标签）、`tags`，可选 `subtitle`（副标题）、`updated`、`description`、`draft`。副标题显示在文章页标题下面、首页头条和分享卡片上；文章列表、首页分栏、订阅和浏览器标签页里只用主标题，所以主标题自己要说得清。分类现在有逆向、内核、杂谈、随笔（草稿测试页是「测试」），尽量用已有的；标签里不要再写分类名。
- 封面可选：`cover: ./封面.webp`（文章文件夹里的图，也可以是外站地址），`coverAlt` 写图片内容（给读屏软件），`coverCaption` 是封面下的图注，别人的照片在这里注明出处（写法同图片，末尾链接显示成「来源」），`coverPosition` 是裁切时留哪一部分（`top`、`bottom`、`left`、`right`，可以两个连写如 `top left`，或 `30% 20%`；默认中间）。封面显示在文章页标题下面（整张），文章是最新一篇时也显示在首页头条（裁成宽幅）；分享卡片右边也是它（裁成竖条）；其他地方不显示。说明在 `src/lib/cover.ts` 开头，测试页 `cover-test`、`cover-test-portrait`、`cover-test-nocaption`。
- 正文标题从 `#` 写起（文章标题是页面上的一级标题，正文的 `#` 构建时自动降成二级；从 `##` 写起的也照样认），编号自动生成（最多四级）。提示框用 Obsidian 的写法：`> [!note] 标题`，下面几行 `> 正文`；类型有 note、tip、warning、danger（Obsidian 的其他类型归到这四种颜色），`[!note]-` 默认折叠、`[!note]+` 可折叠但默认展开。旧的 `:::note[标题]` … `:::` 也照样认。脚注用 `[^1]` 标记、`[^1]: 内容` 定义（习惯放在文末），宽屏排在页边，窄屏收在文末「注释」下，目录最后自动有这一项；不要给脚注另写 `# 参考` 之类的标题。公式直接写 `$…$`、`$$…$$`，构建时转成 MathML。代码块在语言后面可以写 `showLineNumbers`（行号；`showLineNumbers=30` 从 30 开始，`showLineNumbers=30-35,45-50` 按这几段编号，跳号处画虚线）、`title="文件名"`（显示在代码块顶上）、`{2,4-6}`（高亮这几行）、`/词/`（高亮这个词）；行末注释写 `[!code ++]` / `[!code --]`（增删的行）、`[!code highlight]`、`[!code error]` / `[!code warning]` 标记这一行，注释本身不显示。写法的完整说明在 `src/lib/markdown/code.ts` 开头。
- 草稿（`draft: true`）只在本地和预览站生成，在那里和普通文章一样进列表、首页和标签页（预览站每页只放 2 篇，好试分页）；正式站上没有草稿的页面，也不进列表、订阅、站点地图和搜索（预览站的搜索收录草稿，好用测试页试搜索）。测试页都是草稿：`style-test`（正文所有元素，改了正文样式用它看一遍）、`gallery-test`（三十多张照片的画廊）、`photo-test`（正文里插很多照片，带拍摄参数）、`embed-test`（推文、YouTube、视频文件，包括已删除的推文）、`cover-test` 等三篇（封面）。另有一个不是文章的测试页 `/viewer-test/plain/`（和 `/viewer-test/cover/`，加了 `viewport-fit=cover`），在手机上试几种全屏层能不能铺到浏览器的状态栏和工具栏后面：iOS 26 上只有 E、F（放在页面里、不固定在屏幕上）可以，看图器就是这样做的；iOS 改了栏的画法时用它重新试。
- 评论（giscus）按「文章标题 - 浮枕星海」对应仓库 Discussions 里的讨论（Announcements 分类）。改了文章标题，要把对应讨论的标题也改掉。仓库上要一直装着 giscus App。

## 字体

- 字体全部自托管，构建时按每页实际用到的字裁剪（`src/lib/fonts/`）。
- `src/lib/fonts/collect.ts` 里哪些元素用半粗字体、斜体，要和 `src/styles/base.css` 一致，否则裁剪会漏字：用 CSS 设成半粗或斜体的元素，加 `f-heavy` / `f-italic` 类，不要在样式里单独写 `font-weight` / `font-style`。页面脚本写出来的文字（按钮文字等）要加进 `collect.ts` 的 `SCRIPT_TEXT`。
- 拉开字距的中文标签里可能出现英文（标签、代码语言名、提示框标题、链接名）时，英文要标上 `lang="en"`，样式表会让它恢复正常字距：模板里用 `src/components/Mixed.astro`，Markdown 插件里用 `src/lib/latin.ts` 的 `markLatin`。
- 悬停效果写在 `@media (hover: hover)` 里，键盘焦点（`:focus-visible`）的样式写在外面：手机上点过的东西不会一直停在悬停状态。
- 裁剪只看得到网页里的文字和 `placeholder`/`value` 属性：用 CSS 换字体或生成文字的地方（比如 `::first-letter` 首字下沉，靠 `has-initial` 类标出；`content: attr(...)` 写出的编号）也要让 `collect.ts` 知道。

## 加载速度

读者主要在国内，手机和平板上的浏览器很多是 Safari 内核（iPhone、iPad 上的浏览器都是）。新加的东西不要拖慢首屏：

- 页面脚本都直接写在页面里，不单独请求；第三方的只有 Cloudflare Web Analytics（页面加载完再请求）和 giscus（评论区滚到附近才加载）。新加统计、计数之类的第三方脚本也要等页面加载完再请求。
- 字体用 `font-display: swap`，只预加载首屏要用的正文和标题字体；代码和公式字体画到时才下载。
- 不用 CDN 上的前端库；确实需要时先考虑能不能在构建时完成。
- 测国内访问速度和第三方服务能不能用时，要用不经过代理、也不拦截统计类域名的网络，否则结果不准。

## Cloudflare

- 网站是 Workers 上的静态文件：`fusionphoenix.org` 和 `www` 是 Worker 的自定义域名，不要再给这两个名字加 DNS 记录。一条 Redirect Rule 把 `www` 和 http 跳到 `https://fusionphoenix.org`。
- 不需要缓存规则：缓存头写在 `public/_headers`，带哈希的文件（`/_astro/`、`/fonts/`）长期缓存，页面每次验证。
- 旧网址的 301 跳转写在 `public/_redirects`：旧站已经不变了，这是一份固定的清单，新文章不用加。标签页和分类页各用一条带占位符的规则（`/tags/:tag/`、`/categories/:c/`）跳到 `/posts/tag/<标签>/`、`/posts/category/<分类>/`；旧站和本站 2026-12-19 以前既是标签又成了分类的几个词，在前面单独写了跳到分类的规则。旧域名 `universesaurora.top` 用 Redirect Rule 跳到新域名同路径。
- Web Analytics 的统计脚本由 `src/layouts/Base.astro` 插入。Cloudflare 自己的自动插入（区域设置 `rum`）和邮件地址混淆（Email Obfuscation）都要保持关闭，否则它们会往页面里插脚本。用 curl 默认请求头看不到 Cloudflare 插入的脚本，要带浏览器的 `Accept: text/html` 才看得到。

## 依赖更新

Dependabot 每月提 PR：小版本合在一个 PR 里，CI 通过就可以合并；大版本（比如 Astro 升级）单独提，先在预览站看过，确认外观没变再合并。
