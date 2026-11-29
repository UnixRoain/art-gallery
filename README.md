# 光影之间 · 图片画廊

一个从公开 GitHub 仓库自动读取图片的静态网页。打开网页时，它会读取 `images/` 中的图片并显示总数。

## 添加图片

1. 打开 [images 文件夹](https://github.com/UnixRoain/art-gallery/tree/main/images)。
2. 选择 **Add file → Upload files**，上传 JPG、JPEG、PNG、WebP、GIF 或 AVIF 图片并提交。
3. 重新打开网页，或按网页上的“刷新”。新图片和数量会自动出现。

支持 `images/` 中的子文件夹。显示顺序按文件路径自然排序；可以用 `01-标题.jpg` 这样的文件名控制顺序与图片标题。

网页通过 GitHub 公共 API 读取文件列表，因此仓库需要保持公开。若遇到 GitHub API 请求频率限制或网络错误，页面会显示同步提示，并保留随页面发布的首张图片。

## 项目文件

- `index.html`、`style.css`、`main.js`：网页源码。
- `images/`：上传图片的指定文件夹。
- `main.js` 顶部的 `SOURCE`：GitHub 用户名、仓库、分支和图片文件夹配置。

本地预览可以用任意静态 HTTP 服务，以仓库根目录为站点根目录。