# APACHE-DEPLOYMENT.md — Apache 静态部署指南与回滚方案

> **当前验证状态：`NOT_RUN`**（本地工程无实际 Apache 服务器环境，以下为可直接审阅的配置参考与检查清单；正式上线须额外取得目标服务器、目录、域名控制权、审核版本、部署授权与可恢复备份。）

## 1. 所需 Apache 模块

确认目标环境启用：

- `mod_rewrite`（HTTPS、规范域名与单跳 301）
- `mod_headers`（安全响应头与缓存策略）
- `mod_deflate` 或 `mod_brotli`（静态资源压缩）
- `mod_mime`（`application/wasm`、`.woff2`、`.csv`、Pagefind 分片类型）
- 对应 VirtualHost 允许 `AllowOverride FileInfo Options Indexes`（或直接写入主配置）。

## 2. 生产候选包目录

使用 `npm run build:production` 生成的 `dist-production/`（**切勿上传 `dist-preview/`、`private/`、`node_modules/` 或任何 `.txt` 原始附件**）。

## 3. `.htaccess` 配置示例（单跳 301 + 真实 404 + Pagefind / WASM MIME）

```apache
Options -Indexes
DirectoryIndex index.html
ErrorDocument 404 /404.html

# MIME 类型（兼容 Pagefind WASM 与本地字体）
AddType application/wasm .wasm
AddType font/woff2 .woff2
AddType text/javascript .js .mjs
AddType text/csv .csv
AddType application/manifest+json .webmanifest
AddType application/octet-stream .pf_fragment .pf_index .pf_meta .pagefind

# 单跳规范域名 + HTTPS 301（避免多跳重定向链）
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTPS} !=on [OR]
  RewriteCond %{HTTP_HOST} !^vpnzhinan\.com$ [NC]
  RewriteRule ^ https://vpnzhinan.com%{REQUEST_URI} [R=301,L,NE]
</IfModule>

# 安全响应头（生产环境严禁输出 X-Robots-Tag: noindex）
<IfModule mod_headers.c>
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=()"

  # 仅对带内容哈希的 /_astro/* 静态构建资源启用 1 年不可变缓存
  <If "%{REQUEST_URI} =~ m#^/_astro/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
  # 无哈希的图片/图标/OG 分享图设为 30 天缓存，便于随时替换更新
  <FilesMatch "\.(svg|png|webp|avif|ico)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
  <FilesMatch "^robots\.txt$">
    Header set Cache-Control "public, max-age=300, must-revalidate"
  </FilesMatch>
  <FilesMatch "^(sitemap|rss)\.xml$">
    Header set Cache-Control "public, max-age=0, must-revalidate"
  </FilesMatch>
  <FilesMatch "^site\.webmanifest$">
    Header set Cache-Control "public, max-age=86400"
  </FilesMatch>
</IfModule>

# Gzip 压缩
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css application/javascript application/json application/xml image/svg+xml text/csv
</IfModule>
```

## 4. 部署前核查清单

- [ ] 目录首页 `/` 返回 `200` 且 `<meta name="robots" content="index, follow">`。
- [ ] 深层路由（如 `/guide/how-to-choose-vpn/`、`/use/light/`）直接刷新返回 `200`。
- [ ] 不存在的路径返回 **真实 HTTP 404** 并呈现 `/404.html`（含 `noindex, nofollow`）。
- [ ] `http://www.vpnzhinan.com/pricing/` **单跳 301** 至 `https://vpnzhinan.com/pricing/`。
- [ ] `/pagefind/pagefind.js` 与 `.wasm` 分片 MIME 正确，站内搜索可检索中文与英文词。
- [ ] `/robots.txt` 输出 `Allow: /` 与 `Sitemap: https://vpnzhinan.com/sitemap.xml`。
- [ ] `/sitemap.xml` 不含 `/search/` 与 `/404.html`，并包含真实 `<lastmod>`。
- [ ] `/_astro/*`、`/data/*.csv`、`/favicon.svg` 资源路径全部有效。

## 5. 回滚方法

1. 每次部署前将现有站点根目录整体打包备份为时间戳目录（例如 `releases/20261230-bak`）。
2. 如需回滚，使用符号链接原子切回上一版本目录并执行 `apachectl configtest` 与无中断重载 `apachectl graceful`。
3. 本项目尚未执行任何远程部署或搜索引擎索引提交，二者均需单独授权。
