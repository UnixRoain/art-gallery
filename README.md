# 光影之间 · 图片画廊

GitHub Pages 图片画廊：[unixroain.github.io/art-gallery](https://unixroain.github.io/art-gallery/)。上传图片到公开仓库 `UnixRoain/art-gallery` 的 `images/` 文件夹后，GitHub Actions 会重新生成图片清单并发布网页。每次打开网页，它会读取最新清单，展示图片和总数。

## 添加图片

1. 打开 [images 文件夹](https://github.com/UnixRoain/art-gallery/tree/main/images)。
2. 选择 **Add file → Upload files**，上传 JPG、JPEG、PNG、WebP、GIF 或 AVIF 图片并提交。
3. 等待 GitHub Pages 发布完成后，重新打开网页，或按网页上的“刷新”。图片及数量会从生成的清单自动读取。

支持在 `images/` 中使用子文件夹。文件名会用作作品标题。

## 排序与点赞

网页提供推荐、时间和浏览量三种排序。推荐按累计点赞数排列，时间按图片首次加入仓库的提交时间排列，浏览量按累计打开大图的次数排列。每次点击缩略图打开大图，该图片浏览量增加 1；在大图中翻页不会增加浏览量。每位访客都可以重复点赞，不需要登录，也不会记录访客身份。点赞数和浏览量由独立计数接口保存，因此刷新网页后仍会保留。

网页通过 `photos.json` 读取图片清单，避免 GitHub 公共 API 的请求频率限制。图片仓库保持公开；连接异常时，网页会继续显示随站点发布的首张图片并提示同步失败。

## 本地预览

从项目目录启动本地预览：

```powershell
node preview.mjs
```

然后打开 `http://127.0.0.1:4173`。

本地 `dist/` 是网页预览源码，`build-gallery.mjs` 根据 `images/` 生成含上传时间的图片清单。GitHub 仓库根目录存放同一网页源码，并由 `.github/workflows/pages.yml` 发布。点赞接口的源码和数据库迁移位于本地 `likes-api/`，部署在独立的服务中；公开访问的画廊网址仍是 GitHub Pages。
