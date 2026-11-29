# 光影之间 · 图片画廊

一个静态网页，在每次打开时读取公开 GitHub 仓库 `UnixRoain/art-gallery` 的 `images/` 文件夹，自动展示图片和总数。

## 添加图片

1. 打开 [images 文件夹](https://github.com/UnixRoain/art-gallery/tree/main/images)。
2. 选择 **Add file → Upload files**，上传 JPG、JPEG、PNG、WebP、GIF 或 AVIF 图片并提交。
3. 重新打开网页，或按网页上的“刷新”。图片及数量会从 GitHub 自动读取。

支持在 `images/` 中使用子文件夹。显示顺序按文件路径自然排序；可用 `01-标题.jpg` 这样的文件名控制顺序与显示标题。

网页通过公开的 GitHub API 读取文件列表，因此图片仓库必须保持公开。GitHub API 有未登录请求频率限制；连接异常时，网页会继续显示随站点发布的首张图片并提示同步失败。

## 本地预览

从项目目录启动任意静态 HTTP 服务，并把根目录设为 `dist/`，例如：

```powershell
python -m http.server 8000 --directory dist
```

然后打开 `http://localhost:8000`。

`dist/main.js` 顶部的 `SOURCE` 决定 GitHub 用户名、仓库、分支和图片文件夹。

