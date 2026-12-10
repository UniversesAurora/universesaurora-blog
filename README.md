# 浮枕星海

个人博客 <https://fusionphoenix.org> 的源码。用 [Hexo](https://hexo.io) 生成，主题是 [Icarus](https://github.com/ppoffice/hexo-theme-icarus)，部署在 GitHub Pages，前面套了 Cloudflare。

## 分支

- `src`：源码，默认分支。推送到这里就会自动构建并发布。
- `page`：旧发布方式留下的产物分支，已不再使用。

## 本地预览

```sh
npm ci
npm run server        # http://localhost:4000
```

## 写文章

```sh
npx hexo new post <文件名>
```

文章在 `source/_posts/`。封面和缩略图放在 `source/img/covers/`、`source/img/thumbs/`。有公式的文章在头信息里加上：

```yaml
plugins:
  mathjax: true
```

## 定制在哪

主题装在 `node_modules` 里，没有直接改它，定制都在仓库里：

| 文件 | 管什么 |
|---|---|
| `_config.icarus.yml` | 主题配置：菜单、侧栏、评论、统计、CDN |
| `_config.post.yml` / `_config.page.yml` | 文章页和独立页面的侧栏布局 |
| `styles/variables.styl` | 样式变量：颜色、字体、字号、断点 |
| `source/css/custom.styl` | 其余样式 |
| `scripts/` | 构建时的小扩展：加载字体和样式、统计脚本、Mastodon 验证等，每个文件开头有说明 |

## 用到的服务

- 评论：[giscus](https://giscus.app)，存在本仓库的 GitHub Discussions 里
- 统计：Google Analytics、Cloudflare Web Analytics、不蒜子
- CDN：npmmirror、jsDelivr、Google Fonts

## CI

`.github/workflows/pages.yml`：推送到 `src` 时构建、检查外部资源、发布；Pull Request 只构建和检查；每周自动检查一次外部资源是否还在。

维护约定见 [AGENTS.md](AGENTS.md)。
