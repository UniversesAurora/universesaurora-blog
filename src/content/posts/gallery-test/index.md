---
title: 测试：画廊
date: 2026-12-11T20:00:00+08:00
category: 测试
tags: [摄影]
description: 一个三十多张照片的画廊，用来看照片多的时候画廊和看图器的样子。只在本地和预览站生成。
draft: true
---

这一页是草稿，只在本地和预览站生成。图片都是外链，来自 Pixabay 和 GitHub 上一个收集各种相机样张的项目（metadata-extractor-images）：页面直接从原地址加载、不压缩，滚到附近才加载，构建时只读文件开头取尺寸和拍摄参数。Pixabay 的图片去掉了拍摄参数，相机样张保留着，所以后者点开能看到相机和参数。

画廊的写法是 `> [!gallery] 图注`，下面每行一张图，空一行 `>` 换一排。每排的照片排成同样高度、铺满一行，不裁切；一排太长时拆成几行，不会剩一张单独一行。点任何一张全屏看，左右滑动或按方向键翻页，双指或双击放大。

# 很多照片

> [!gallery] 三十多张照片：前面是 Pixabay 的（没有拍摄参数），后面是各种相机拍的样张（带拍摄参数）
> ![海边的礁石](https://cdn.pixabay.com/photo/2023/03/05/16/20/sea-7831815_1280.jpg)
> ![山顶上的剪影](https://cdn.pixabay.com/photo/2016/10/28/07/04/men-1777352_1280.jpg)
> ![樱花和小桥](https://cdn.pixabay.com/photo/2020/04/05/09/22/cherry-blossoms-5005234_1280.jpg)
>
> ![山顶的十字架](https://cdn.pixabay.com/photo/2018/10/27/18/18/nature-3777181_1280.jpg)
> ![湖上的小船](https://cdn.pixabay.com/photo/2025/10/01/09/01/boat-9866008_1280.jpg)
>
> ![雪地里的两个人](https://cdn.pixabay.com/photo/2022/02/09/12/16/wedding-7003291_1280.jpg)
> ![秋天的城堡](https://cdn.pixabay.com/photo/2026/11/08/02/06/haim_charbit-autumn-10562289_1280.jpg)
> ![日落](https://cdn.pixabay.com/photo/2026/06/07/09/48/09-48-39-827_1280.jpg)
> ![相机](https://cdn.pixabay.com/photo/2020/04/30/17/05/camera-5113699_1280.jpg)
>
> ![放无人机的人](https://cdn.pixabay.com/photo/2018/06/04/14/31/drone-3453361_1280.jpg)
> ![吉普车上的朋友](https://cdn.pixabay.com/photo/2019/06/23/08/05/friends-4293090_1280.jpg)
> ![幻灯片](https://cdn.pixabay.com/photo/2022/12/21/13/51/slide-7670103_1280.jpg)
>
> ![夕阳下的剪影](https://cdn.pixabay.com/photo/2026/11/21/18/55/shimabdinzade-sunset-10582722_1280.jpg)
> ![对着夕阳的相机](https://cdn.pixabay.com/photo/2020/06/26/21/36/sunset-5344024_1280.jpg)
>
> ![田野里的小教堂](https://cdn.pixabay.com/photo/2022/12/06/10/25/landscape-7638656_1280.jpg)
> ![云层里的光](https://cdn.pixabay.com/photo/2020/06/18/17/08/sunset-5314319_1280.jpg)
> ![海湾和三脚架](https://cdn.pixabay.com/photo/2025/04/30/05/57/bay-9568512_1280.jpg)
> ![喜马拉雅山](https://cdn.pixabay.com/photo/2026/09/24/00/53/yaomuyu-nepal-10489603_1280.jpg)
>
> ![傍晚的海滩](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Canon%20EOS%205D%20Mark%20II.jpg)
> ![退潮后的天空](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Canon%20EOS%205D%20Mark%20III.jpg)
> ![秋天的池塘](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Canon%20PowerShot%20S95.jpg)
>
> ![很近地拍一株植物](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Canon%20EOS%2070D.jpg)
> ![樱花](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Nikon%20Coolpix%20P340.jpg)
> ![仰拍两栋楼](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Leica%20D-LUX%20%28Typ%20109%29.jpg)
> ![无人机俯拍的林间小路](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/DJI%20Phantom%204%20%281%29.jpg)
>
> ![雪压着的树枝](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/FujiFilm%20X10.jpg)
> ![一丛白花](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Olympus%20E-M5.jpg)
>
> ![雪后的议会大厦](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Google%20Pixel%202.jpg)
> ![大英博物馆的中庭](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Panasonic%20Lumix%20DMC-GF2.jpg)
> ![玻璃幕墙围着的院子](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Sony%20ILCE-5000%20%28A5000%29.jpg)
>
> ![树冠和天空](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Nikon%20D300.jpg)
> ![路灯](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Samsung%20NX1.jpg)
> ![长着青苔的墙](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Leica%20X%20VARIO%20%28Typ%20107%29.jpg)

# 只有两张

> [!gallery] 两张横拍
> ![秋天的池塘](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Canon%20PowerShot%20S95.jpg)
> ![树冠和天空](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Nikon%20D300.jpg)

# 一张竖拍单独一排

一排只有一张竖拍的照片时，这一排收窄、居中，不会撑成一整屏高。

> [!gallery]
> ![樱花](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Nikon%20Coolpix%20P340.jpg)

# 混在正文里

画廊后面接着正文，再放一张普通配图：看图器从它也能翻到上面画廊里的照片，整篇文章的图是一组。

![大英博物馆的中庭](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Panasonic%20Lumix%20DMC-GF2.jpg)
