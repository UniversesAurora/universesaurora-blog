---
title: 样式测试：正文里能出现的所有元素
subtitle: 标题、列表、代码、公式、提示框和脚注，改了正文样式就从头到尾看一遍
date: 2026-12-10T12:00:00+08:00
category: 测试
tags: [Markdown]
description: 把文章里可能出现的元素都排一遍，用来检查样式。只在本地和预览站生成，正式站不会有这一页。
draft: true
---

这一页把文章正文里能写出来的元素都排一遍，用来检查样式。它是草稿：只在本地和预览站生成，哪里都不列出，也不进搜索。正文第一段的第一个字会下沉，段末是收尾符号。中英文混排时，English words、数字 2024 和 `inline code` 都应该和汉字对齐。

# 文字格式

**粗体**、*斜体*、***粗斜体***、~~删除线~~、<mark>高亮标记</mark>、<kbd>Ctrl</kbd> + <kbd>C</kbd> 按键、<abbr title="Linux Kernel">内核</abbr>缩写。上标 x^2^ 和下标 H~2~O。行内代码 `struct sk_buff *skb`，行内链接 [站内文章](/posts/bonjour-fix/)、[外部链接](https://www.kernel.org/) 和自动链接 <https://fusionphoenix.org>。

Latin text with *italic*, **bold** and “curly quotes” — an em dash, an ellipsis… and numbers 0123456789.

这是一个很长的段落，用来看行距、字距和换行是否舒服。阅读障碍友好的排版要求行距宽松、段落之间留空、不用两端对齐，所以每一行的右边缘会参差不齐，这是有意为之。段落足够长时，读者的视线从行尾回到下一行行首，应该不费力，也不会跳行。再多写几句，让它在手机上也能折成五六行，方便观察。

# 标题层级

正文的标题从 `#` 写起（文章标题本身是页面的一级标题，正文的 `#` 在页面上是二级）。每级标题前面都有编号，点编号可以跳转到这一节（地址栏会带上这一节的链接）。`#` 的编号前一直有 §，其他级别把鼠标放到标题上才出现 §。

## 第二级（`##`）

编号 §2.1，在目录的第二层。

### 第三级（`###`）

编号 §2.1.1，在目录的第三层。

#### 第四级（`####`）

编号 §2.1.1.1，是编号的最后一级。

##### 第五级（`#####`）

不编号，也不进目录，鼠标放上去显示 §；字比正文略小，颜色浅一些。

# 列表

无序列表：

- 第一项
- 第二项，里面有**粗体**和 `代码`
  - 嵌套的第一项
  - 嵌套的第二项
    - 第三层
- 第三项

有序列表：

1. 下载内核源码
2. 配置 `.config`
   1. 打开 `CONFIG_NVDIMM`
   2. 关掉不需要的驱动
3. 编译并安装

任务列表：

- [x] 已经完成的事
- [ ] 还没做的事

定义列表：

sk_buff
: 内核网络栈里表示一个数据包的结构体。

initramfs
: 内核启动时最先挂载的内存文件系统。
: 第二条释义。

# 引用

> 引用块：别人的话，或者原文摘录。
>
> 第二段引用。
>
> > 嵌套的引用。
>
> — 引用出处

# 提示框

:::note[注意]
普通提示框，用来补充说明。里面也可以有 `代码` 和[链接](/about/)。
:::

:::tip[小技巧]
建议类的提示。
:::

:::warning[内容已过时！]
警告类的提示：文章内容可能已经不适用。
:::

:::danger[危险操作]
危险类的提示：这样做可能会丢数据。
:::

:::note
没有标题的提示框。
:::

也可以用 Obsidian 的写法：

> [!tip] Obsidian 写法
> 第一行是类型和标题，下面是正文。
>
> 可以有多段。

> [!warning]- 折叠起来的提示框
> 类型后面写 `-` 默认折叠，写 `+` 默认展开、可以收起。

> [!info]-
> 折叠但没写标题，标题用类型的默认说法。

> [!note]
> 没有标题的 Obsidian 提示框。

> 普通引用不受影响。

# 代码

短代码：

```c
#include <stdio.h>

int main(void) {
    printf("hello, world\n");
    return 0;
}
```

带行号的代码（在代码块语言后面写 `showLineNumbers`）：

```python showLineNumbers
def fib(n: int) -> int:
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

print([fib(i) for i in range(10)])
```

从文件中间摘出来的几行，行号接着原文件写（`showLineNumbers=812`），摘了不连续的两段时写成 `showLineNumbers=812-815,1046-1050`，行号跳开的地方有一道虚线：

```c title="net/core/skbuff.c" showLineNumbers=812-815,1046-1050
void __kfree_skb(struct sk_buff *skb)
{
	skb_release_all(skb, SKB_DROP_REASON_NOT_SPECIFIED);
	kfree_skbmem(skb);
struct sk_buff *skb_clone(struct sk_buff *skb, gfp_t gfp_mask)
{
	struct sk_buff_fclones *fclones = container_of(skb,
						       struct sk_buff_fclones,
						       skb1);
```

带文件名、高亮第 2 行和第 4 到 5 行、高亮单词 `UUID`：

```ini title="/etc/fstab" {2,4-5} /UUID/
# <file system>  <mount point>  <type>  <options>  <dump>  <pass>
UUID=1b2c-3d4e   /boot/efi      vfat    umask=0077 0       1
UUID=5f6a-7b8c   /              ext4    defaults   0       1
tmpfs            /tmp           tmpfs   defaults   0       0
/swapfile        none           swap    sw         0       0
```

用行末注释标记：增删的行、强调的行、错误和警告：

```c title="src/net/skbuff.c" showLineNumbers
static int check_len(unsigned int len)
{
	if (len > sizeof(buf)) // [!code --]
	if (len >= sizeof(buf)) // [!code ++]
		return -EINVAL; // [!code highlight]
	memcpy(buf, src, len); // [!code error]
	printk("copied %u bytes\n", len); // [!code warning]
	return 0;
}
```

语言名放得下的（比如 C、Go），右对齐在行号上方；放不下的（比如下面的 Shell）就不对齐，也不画竖线。文件路径很长时可以横向滚动，鼠标停在上面显示完整路径，点一下复制：

```sh title="/usr/lib/modules/6.12.0-55.el10.x86_64/kernel/drivers/scsi/megaraid/megaraid_sas.ko.xz" showLineNumbers=120
modinfo megaraid_sas | grep -E '^(version|srcversion)'
dracut --force --add-drivers megaraid_sas
```

Python、TypeScript、Dockerfile 也都比三位行号宽，语言名和文件名照没有行号时那样从正文的位置排起，头部不画竖线。短路径：

```python title="setup.py" showLineNumbers
from setuptools import setup

setup(name="demo", version="0.1.0")
```

长路径：

```typescript title="packages/frontend/src/components/settings/notifications/NotificationPreferencesPanel.tsx" showLineNumbers=212
export function NotificationPreferencesPanel({ user }: { user: User }) {
  const [prefs, setPrefs] = useState(user.notificationPreferences);
  return <Panel title="通知">{/* … */}</Panel>;
}
```

没有路径：

```dockerfile showLineNumbers
FROM node:24-alpine
WORKDIR /app
COPY . .
```

四位行号的 Go，语言名放得下，带中等长度的路径：

```go title="src/runtime/proc.go" showLineNumbers=4180
func goexit0(gp *g) {
	gdestroy(gp)
	schedule()
}
```

超过 24 行的代码会折叠，折叠时可以在框里上下滚动，点下面的按钮展开全部：

```c showLineNumbers
struct sk_buff {
	union {
		struct {
			/* These two members must be first to match sk_buff_head. */
			struct sk_buff		*next;
			struct sk_buff		*prev;

			union {
				struct net_device	*dev;
				/* Some protocols might use this space to store information,
				 * while device pointer would be NULL.
				 * UDP receive path is one user.
				 */
				unsigned long		dev_scratch;
			};
		};
		struct rb_node		rbnode; /* used in netem, ip4 defrag, and tcp stack */
		struct list_head	list;
		struct llist_node	ll_node;
	};

	struct sock		*sk;

	union {
		ktime_t		tstamp;
		u64		skb_mstamp_ns; /* earliest departure time */
	};
	/*
	 * This is the control buffer. It is free to use for every
	 * layer. Please put your private variables there. If you
	 * want to keep them across layers you have to do a skb_clone()
	 * first. This is owned by whoever has the skb queued ATM.
	 */
	char			cb[48] __aligned(8);

	unsigned int		len,
				data_len;
	__u16			mac_len,
				hdr_len;
};
```

很长的一行不换行，横向滚动：

```bash
qemu-system-x86_64 -machine pc,nvdimm=on -m 4G,slots=4,maxmem=32G -object memory-backend-file,id=mem1,share=on,mem-path=/tmp/nvdimm,size=4G -device nvdimm,id=nvdimm1,memdev=mem1 -kernel bzImage -append "console=ttyS0 root=/dev/sda"
```

差异：

```diff
-	if (len > sizeof(buf))
+	if (len >= sizeof(buf))
 		return -EINVAL;
```

没有语言的代码（不显示语言名）；中英文混排时，一个汉字正好占两个英文字符的宽度，用空格对齐的内容不会错位：

```
IPv6 地址 . . . . . . . . . . : 2001:db8::200(首选)
子网掩码  . . . . . . . . . . : 255.255.255.0
DNS 服务器  . . . . . . . . . : 2001:db8::1
Default Gateway . . . . . . . : 192.168.2.1
```

很长的一行可以点代码块右上角的换行按钮自动换行：

```text
这是一行很长很长的日志输出，内容超出了代码框的宽度：[2024-09-30 21:37:00] mDNSResponder: Bonjour service failed to register on interface en0 because of an IPv6 stack overflow in the packet handler.
```

# 表格

| 字段 | 类型 | 说明 |
|:---|:---:|---:|
| `next` | `struct sk_buff *` | 下一个包 |
| `len` | `unsigned int` | 数据长度 |
| `cb` | `char[48]` | 各层私有的控制块，可以放任何东西 |

列多的宽表格在窄屏上自己横向滚动，不把整页撑宽：

| 版本 | 发布日期 | 内核 | 默认文件系统 | 初始化系统 | 引导程序 | 包管理器 | 说明 |
|---|---|---|---|---|---|---|---|
| 12 | 2023-06-10 | `6.1` | `ext4` | `systemd` | `GRUB 2` | `apt` | 长期支持版本，五年安全更新 |
| 13 | 2025-08-09 | `6.12` | `ext4` | `systemd` | `GRUB 2` | `apt` | 当前稳定版本 |

# 数学公式

行内公式 $E = mc^2$，以及 $\sum_{i=1}^{n} i = \frac{n(n+1)}{2}$ 这样带求和号的。

独立公式：

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

$$
\text{圆的面积} = \pi r^2, \qquad \text{当 } r = 2 \text{ 时，面积为 } 4\pi
$$

$$
\mathbf{A} = \begin{pmatrix} a_{11} & a_{12} \\ a_{21} & a_{22} \end{pmatrix}, \quad \det \mathbf{A} = a_{11}a_{22} - a_{12}a_{21}
$$

# 图片

单独一行的图片会变成带编号的插图，替代文字成为图注，点击可以放大：

![Windows 事件查看器里的错误日志](./screenshot.webp)

别人的图片在图片地址后面用引号写出处（作者、协议，末尾的链接变成「来源」），显示在图注里，看图器里也有：

![借用的图片（这里只是演示写法）](./screenshot.webp "图：示例作者，CC BY 4.0 https://example.com/photo")

# 画廊

几张照片放在一个 `> [!gallery] 说明` 里，一行一张图；空一行 `>` 开始新的一排。每排按照片的比例铺满宽度，点开全屏看，左右滑动翻页。

> [!gallery] 测试画廊：比例不同的几张图
> ![海边的礁石](https://cdn.pixabay.com/photo/2023/03/05/16/20/sea-7831815_1280.jpg)
> ![樱花和小桥](https://cdn.pixabay.com/photo/2020/04/05/09/22/cherry-blossoms-5005234_1280.jpg)
> ![湖上的小船](https://cdn.pixabay.com/photo/2025/10/01/09/01/boat-9866008_1280.jpg)
>
> ![山顶的十字架](https://cdn.pixabay.com/photo/2018/10/27/18/18/nature-3777181_1280.jpg)
> ![仰拍两栋楼](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Leica%20D-LUX%20%28Typ%20109%29.jpg)
> ![大英博物馆的中庭](https://raw.githubusercontent.com/drewnoakes/metadata-extractor-images/main/jpg/Panasonic%20Lumix%20DMC-GF2.jpg)

更多照片的画廊见「测试：画廊」，普通排布的很多照片见「测试：一篇很多照片的文章」。

# 脚注

正文里的脚注标号[^1]，宽屏时注释排在右边页边，窄屏时收在文末。再来一个更长的注释[^long]。

[^1]: 第一条脚注。
[^long]: 第二条脚注，内容比较长，用来看旁注在页边折成多行时的样子，以及里面的[链接](https://example.com)和 `代码`。

# 其他

折叠内容：

<details>
<summary>点击展开</summary>

折叠起来的内容，可以放不常用的细节。

</details>

分隔线：

---

分隔线之后的最后一段，段末有收尾符号。
