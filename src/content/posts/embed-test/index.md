---
title: 测试：推文、YouTube 和视频
date: 2026-12-12T04:00:00+08:00
category: 测试
description: 嵌入推文、YouTube 视频和视频文件的各种情况，用来看卡片、封面、播放器和取不到时的样子。只在本地和预览站生成。
draft: true
---

推文、YouTube 视频和视频文件都像图片一样写：`![说明](地址)` 单独占一行。构建时只取文字和数字（推文的正文、作者、时间、点赞数，视频的标题），图片和视频都不存到本站，看的时候直接从 X、YouTube 加载，滚到附近才加载；加载不到的就空着。

# 推文

只有文字的推文：

![](https://x.com/jack/status/20)

带三张图片的推文，图片点开是全屏看图器：

![](https://x.com/NASA/status/2130415726422802618)

带一张图片：

![NASA 预告流星雨](https://x.com/NASA/status/2131076174310703349)

很多张图片（X 现在允许超过四张）：

![](https://x.com/NASA/status/2130037478379663637)

带视频的推文，视频在卡片里直接播放：

![](https://x.com/NASA/status/2129970197230489816)

带链接预览卡片的日文推文（链接在正文末尾时不重复显示）：

![](https://x.com/vercel/status/2125056464494727515)

引用了另一条推文（被引用的推文里有视频）：

![](https://twitter.com/astrodotbuild/status/1976678053540700404)

已经删除的推文：

![](https://x.com/elonmusk/status/1629307668568633344)

# YouTube

普通视频，点封面才加载 YouTube 的播放器：

![](https://www.youtube.com/watch?v=dQw4w9WgXcQ)

从第 43 秒开始播放，自己写了说明：

![一首老歌](https://youtu.be/dQw4w9WgXcQ?t=43)

另一个视频：

![](https://www.youtube.com/watch?v=aqz-KE-bpKQ)

# 视频文件

放在文章文件夹里的视频，原样复制到网站上，用浏览器自带的播放器：

![曼德博集合，6 秒](./mandelbrot.mp4)

竖屏视频：

![渐变色，5 秒](./gradients.mp4)

外站的视频地址，原样从那里加载：

![MDN 的示例视频](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4)
