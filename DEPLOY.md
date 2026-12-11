# 作品集部署与日常更新

## 实际站点与仓库

- 腾讯云正式网址：<https://yangwenxiang.com/>
- 腾讯云 IP 备用入口：<http://115.159.25.132/>
- 原 GitHub Pages 网址保持不变：<https://wenxiangyang65-lgtm.github.io/>
- 仓库：<https://github.com/wenxiangyang65-lgtm/wenxiangyang65-lgtm.github.io>
- 发布分支：`main`
- 服务器：腾讯云轻量应用服务器，上海，Ubuntu 22.04 LTS，实例 `lhins-27kgc1ew`。
- 服务器部署账号：`portfolio-deploy`，没有 sudo 权限；管理员仍使用原来的 `ubuntu` 账号。
- 正式域名 yangwenxiang.com 与 www.yangwenxiang.com 已解析至腾讯云，并启用 HTTPS；HTTP 自动跳转到 HTTPS。GitHub 原入口保持独立可用。

这是完整静态网站，含已经导出的 Next.js AWE 页面和其余独立项目页面。服务器只需要 Nginx、Python 3 和 rsync；不需要 Node 常驻进程、PM2 或数据库。构建由 GitHub 完成，图片编码使用锁定版本的 sharp 开发依赖。

## 本地项目与服务器目录

```text
content/projects.json       项目顺序、名称、简介、封面、入口
dist/                       网站源文件和素材；可以修改
  assets/                   主页、简历、唱片封面
  projects/<slug>/          各项目独立的页面、文案、图片、视频、字体
scripts/                    内容生成、检查、构建、上传和公网验证
deploy/                     Nginx 模板、服务器配置、发布工具、首次安装脚本
tests/                      发布失败保护和回滚测试
build/                      构建产物；自动生成，不提交
.github/workflows/          腾讯云与原 GitHub Pages 两套发布流程
```

服务器实际运行根目录：`/srv/yang-wenxiang-portfolio/current`。

```text
/srv/yang-wenxiang-portfolio/
  .incoming/<版本号>/       新版本上传区，不对外访问
  releases/<版本号>/        已完整上传的版本
  current -> releases/...   当前公开版本，原子切换
  previous -> releases/...  前一个正常版本，用于快速回滚
  logs/deploy.jsonl         发布、失败、回滚和清理记录
  .deploy.lock              防止同时切换版本的锁
```

Nginx 配置：`/etc/nginx/sites-available/yang-wenxiang-portfolio`。
服务器发布配置：`/etc/portfolio-deploy.json`。
发布工具：`/usr/local/lib/portfolio-deploy.py`。
这三个系统文件归 root 所有；部署账号不能修改它们，也不影响其他虚拟主机。

Nginx 已配置开机启动。`current` 软链接在重启后仍然指向完整版本，无需手动恢复进程。原有默认配置和其他网站不被删除。静态项目使用真实目录的 `index.html`，支持刷新项目网址；不存在的资源返回真实 404，避免误把首页当成图片或脚本。[Nginx 静态托管文档](https://docs.nginx.com/nginx/admin-guide/web-server/serving-static-content/)

## 自动部署如何工作

推送 `main` 后，`Publish to Tencent Cloud` 工作流自动执行：

1. 安装锁定依赖，运行发布保护测试。
2. 检查所有项目入口、HTML 与 CSS 的本地资源引用、JS 语法、JSON 和敏感文件。
3. 把 `dist/` 打包到 `build/`，生成目录配置和包含每个文件大小、SHA-256 的清单。
4. 经 SSH 上传至新的 `.incoming/<提交号-运行号-尝试号>/`。按文件内容校验变化，未改变的素材从当前版本创建硬链接，只传修改的文件。更新后的文件写到新文件中，不会改旧版本的共享素材。
5. 服务器逐文件校验后才切换 `current`。上传或校验失败时旧版不受影响。
6. Nginx 本地检查当前版本、主页和全部项目；失败自动把链接切回旧版。
7. 外网验证提交号、全部项目入口、封面/简历图片、视频大小与视频 Range 请求。

构建失败不会连接服务器；上传失败不会修改当前目录。相同时间的发布排队执行。至少保留最近三个成功版本（首次上线只有一个，随后随正常更新积累）；当前与前一个版本额外受保护。失败版本不会被当作可回滚版本。

原来的 `Publish portfolio` 工作流也使用相同检查和构建产物，继续更新同一个 GitHub Pages 地址。两个托管地址独立，腾讯云更新不改变 GitHub 地址。

## 密钥和配置

GitHub 的 `tencent-production` 环境存放：

| Secret | 用途 |
| --- | --- |
| `TENCENT_HOST` | SSH 服务器地址 |
| `TENCENT_PORT` | SSH 端口，当前 22 |
| `TENCENT_USER` | 专用部署账号 |
| `TENCENT_SSH_KEY` | 专用 SSH 私钥 |
| `TENCENT_KNOWN_HOSTS` | 已与腾讯云终端核对的服务器公钥 |

仓库变量 `TENCENT_DEPLOY_ENABLED=true` 启用腾讯云发布；`TENCENT_SITE_URL` 是公网验证地址。没有服务器密码、私钥或 Token 在仓库里。SSH 使用固定主机公钥校验，未使用关闭校验或每次发布重新信任未知公钥的做法。服务器 authorized_keys 的 `restrict` 禁止转发和交互式 PTY。密钥仅交给专用部署账号。[GitHub Secrets 文档](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)

本机 SSH 别名为 `portfolio-tencent`，配置在 `~/.ssh/config`；专用私钥位于 `~/.ssh/portfolio_tencent_deploy_20261008`，不属于项目目录。不要把该文件粘贴到聊天或上传到仓库。换电脑后需要重新安全授权本机连接，GitHub 自动部署仍然可用。

## 在 Codex 修改和发布

直接描述修改，例如「把许我一匹马吧的封面替换成这张图片」或「把某项目放到第四位」。Codex 在对应项目目录和中央配置里修改，保留现有设计。

修改完成后说 **「发布网站」**。Codex 按 `AGENTS.md` 检查、测试与构建，说明准备发布哪些内容。你确认后，Codex 提交并推送 `main`，等待两套工作流完成，检查线上网站并提供地址。日常内容更新不需要再登录服务器。

如果手动维护，检查命令为：

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run content
npm test
npm run build
```

不要直接修改 `build/`。`content/projects.json` 的父项目继续维护页面与原片素材；每项中的 `catalogItems` 维护分类入口，按父项目及子项的数组顺序在对应分类内显示。四类顺序为品牌整合、品牌影像、运营视觉、个人探索，品牌 IP 与三维作品归入运营视觉。原编号 `n` 用于原版美术，不因展示顺序改变。前八项的卡片文字已印在图片里，修改图片中的字需要替换原素材；配置里的名称控制链接、提示与目录下方的文字。

中央配置里的 `description` 在构建时同步到项目页面的描述元数据，供分享和搜索使用，不插入新视觉元素。各项目可见正文仍在各自页面或已有数据文件里。例如徐杰在 `dist/projects/xujie/site-data.json`，许我一匹马吧在其 `project-data.js`，初瑞雪有独立 `project-profile.js` 和各章节文件。不要把不同项目的数据合并到一个大文件。

需要先播放成片的唱片入口，在同一项目配置中添加 `films` 数组，每项包含 `label`、`src`、`poster`。路径从站点根目录开始，指向该项目已有的视频和封面，不复制视频到首页；第一项为默认影片。点击唱片先打开播放器，点击“查看项目详情”才进入网页，关闭播放器回到原目录位置。没有 `films` 的项目继续直接打开详情页。构建会验证影片路径，并为影片和封面生成内容版本参数；以后替换成片仍执行 `npm run content`。

新增项目优先沿用现有唱片模板：在 `dist/projects/<新slug>/` 新建详情页，把圆形封面放入明确命名的素材目录，在中央配置增加唯一 `n`、`slug`、`title`、`label`、`year`、`description`、`entry`、`cover`、`category` 和 `template: "sleeve"`。页数和滚动计数自动跟随项目数量，不必修改动画脚本。编辑详情页后把 `/project-navigation.js` 和 `/desktop-preview.js` 接入，沿用现有返回目录与手机预览行为。

大量替换素材时，可以先把同一提交的构建文件通过本机上传到 `/srv/yang-wenxiang-portfolio/.incoming/<提交号>-0-1/`，作为不对外开放的上传缓存。Actions 会按校验和复用其中相同的文件，完整验证最终版本后再切换线上目录；没有缓存时沿用正常上传流程。缓存不会提前改动线上版本，也不会改变回滚目录。

## 查看结果与日志

- 打开仓库的 [Actions](https://github.com/wenxiangyang65-lgtm/wenxiangyang65-lgtm.github.io/actions)，查看 `Publish to Tencent Cloud` 的最新运行。成功运行会在 Summary 提供网站链接和提交号。
- 公开 `/_release.json` 只有版本号、提交号、时间和校验结果，没有密钥。可以用它确认自己正在看哪个版本。
- 构建产物在 GitHub 保留 7 天；GitHub 日志和服务器实际版本目录是不同的保留机制。
- 服务器发布日志：`/srv/yang-wenxiang-portfolio/logs/deploy.jsonl`。
- Nginx 日志：`/var/log/nginx/portfolio-access.log`、`portfolio-error.log`，管理员可查看。

Codex 可以使用：

```bash
ssh portfolio-tencent 'python3 /usr/local/lib/portfolio-deploy.py status'
ssh portfolio-tencent 'tail -50 /srv/yang-wenxiang-portfolio/logs/deploy.jsonl'
```

不要通过删除线上文件修复失败；先看是构建、SSH、磁盘、校验、Nginx 还是外网访问失败。

## 恢复上一个正常版本

告诉 Codex「回滚到上一个正常版本」。专用账号可直接安全切换：

```bash
ssh portfolio-tencent 'python3 /usr/local/lib/portfolio-deploy.py rollback'
```

指定保留的版本也可传完整版本号。工具先核对清单和成功标记，切换后检查 Nginx；失败则恢复原链接，不删除版本。回滚是服务器即时操作，不改变 GitHub 提交历史；后续推送 main 会再次发布新构建。长期撤销错误内容时，还需要在 GitHub 中恢复对应内容并正常发布。第一次上线时还没有前一个版本，工具会准确报告这一状态。

## 域名与 HTTPS

拿到域名后告诉 Codex 域名和希望使用的主机名即可。服务器在上海；域名上线前需要核对备案和接入状态，不填写或提交身份材料来替代你本人操作。当前公网 IP 可用于访问测试；腾讯云说明，域名解析到大陆服务器前需办理对应备案，纯公网 IP 测试可暂不备案。[腾讯云备案说明](https://cloud.tencent.com/document/api/243/19630)

后续顺序：把域名 A 记录指向 `115.159.25.132`；添加独立域名虚拟主机；配置经验证的 TLS 证书和自动续期；只放通所需 443 端口；测试 `nginx -t` 后 reload；把 HTTP 转到 HTTPS；更新 `TENCENT_SITE_URL`。同时更新 `/etc/portfolio-deploy.json` 的 `server_name`，使本地检查仍然命中作品集站点。配置源码模板也同步更新，避免以后误覆盖。新域名验证成功前保留 IP 和 GitHub 原入口。

已使用自有域名时，更换域名沿用同样步骤，旧入口是否重定向按用户要求处理。不要擅自购买域名或开通付费证书。

## 图片、视频与 COS

当前约 800MB，服务器足够容纳站点与最近三个版本。Nginx 原生支持视频范围请求；素材保持原来的项目目录，构建校验能检查漏传或损坏。入口脚本、页面、JSON 不长期缓存；封面素材配置按内容生成版本参数，方便替换后刷新。

本次没有开通 COS、CDN 或迁移素材。当前体积不足以构成迁移的必要条件；后续视频明显增加或访问量变大时，再根据实际流量和成本评估 COS。COS 的存储、请求次数和外网下载流量分别计费；迁移前需确认预算、域名、缓存和兼容性，不让付费服务成为发布前提。[腾讯云 COS 计费概述](https://cloud.tencent.com/document/product/436/16871)

## 分类目录维护

每个分类项包含唯一 `id`、`group`、`title`、`summary`、`tags`、`year`、`image`、`entry` 与 `filmFirst`。`group` 可为 `integrated`、`film`、`operations`、`ip`、`explore`；`entry` 必须指向所属父项目，可加章节锚点。先看片的项目将 `filmFirst` 设为 true，并继续使用父项目的 `films`。分类在首页原位展开，最多同时展开一类，少于三项时并排显示。新建合辑章节时，在保持原稿完整展示的前提下添加对应锚点，并检查电脑与手机的实际跳转位置。

## 透明文件夹目录（2026-10-17）

采用用户选定的第 06 套静态方案：居中标题、透明文件夹、大图预览，电脑和 818px 窗口按上三下二排列，窄平板为两列，手机为一列。分类仍来自 `catalogItems`，不更改项目归类或资源。

分类面板位于文件夹网格的同级，在所选文件夹所在视觉行下方展开；改变窗口宽度时重新定位，保持作品选择。收起按钮返回对应文件夹，键盘支持方向键与 Home/End。点击唱片先将其对齐到原始唱片组，再保存位置并打开影片或详情，保证循环边缘的重复唱片也能正确返回和恢复焦点。原弹簧参数、轮播、媒体与正文不变。


## 发布图片编码与体积检查（2026-10-20）

新增运营项目后，构建会对发布目录内较大的静态 WebP 进行编码优化。`dist/` 原图和所有视频保持不变，像素尺寸和透明通道必须一致；动画 WebP 跳过。发布编码默认质量 90，仅在体积超标时对部分大图逐级使用质量 86、82、78，始终从源文件编码。详情记入构建产物 `image-optimisation.json`。

该步骤使用锁定的 sharp 开发依赖，随 `npm ci` 安装。`.publish-image-cache/` 是可删除的本地构建缓存，不提交。最后的发布清单对实际优化后的文件重新计算摘要。构建验证发布包小于 1 GB；超过时停止构建，不更新线上。GitHub Pages 大小限制见 [官方说明](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。

## 已发布图片复用（2026-10-21）

`content/published-images.json` 记录源图和已发布图片的 SHA-256、字节数及编码质量。源图摘要一致时，构建可从原腾讯云地址复用已发布的图片；下载后同时核对摘要、尺寸、透明通道和静态页数。无法下载或不匹配时自动从原图编码，不依赖远端文件的可信度。未改动的图片避免重复编码，原稿和全部视频保持不变。

## 故事片段与旧素材保留（2026-10-21）

骏马迎春的九段故事视频由原始 1080p 成片截取，时间范围保存在该项目的 chapters.json，并同步到 offline-data.js。发布用 H.264 静音短片位于 assets/story-clips/；完整成片和原图片继续保留。

content/publish-exclusions.json 仅列出该项目已不再引用的旧版静态图。构建跳过这些文件，原图仍完整保存在 dist/ 中，为高清视频留出发布空间。测试会阻止当前页面重新引用排除文件。

发布图片下载会同时支持原腾讯云和原 GitHub Pages 镜像。Actions 优先从 GitHub 获取；网络失败、大小或 SHA-256 不一致时切换到另一镜像，只有全部镜像均未通过校验时才重新编码源图，避免短暂下载失败使发布超时。

## 无损加载优化与服务器缓存

`portfolio-performance.js` 只延迟原稿 SVG 中远离视口的外链图片；不改原图、裁切、坐标或遮罩。原稿的大图窗口会先恢复所选模块全部图片，再打开和导出。普通页面使用原生图片懒加载和异步解码。

构建通过 `scripts/delivery.mjs` 为本地 CSS/JS 引用写入内容摘要版本，并生成 HTML/CSS/JS/JSON 的 `.gz` 无损传输副本。图片、视频、字体不生成替代品；已有发布图片同时核对固定 SHA-256，不一致即停止发布。

新版 `deploy/nginx-portfolio.conf` 只对带 16 位内容摘要 `v` 参数的 CSS/JS 使用长期缓存，HTML、健康检查和无内容摘要的代码保持重新验证。图片和视频沿用原缓存时长，避免旧版作品滞留。GitHub Pages 的响应头仍由平台管理。

Nginx 配置需管理员安装；网站发布账号没有该权限。将本目录的 `nginx-portfolio.conf` 与 `apply-performance-config.sh` 放在同一服务器文件夹，在管理员终端运行 `sudo bash /所在文件夹/apply-performance-config.sh`。脚本备份现有专属站点配置，先执行 `nginx -t`，通过后才重载；失败会恢复原配置。不修改其他站点、域名或图片视频资源。

## 整站同步与共享视频（2026-11-19）

辛选营销案例与独立 AI 影片项目共用 `content/video-sources.json` 指定的原高清成片。构建生成 `shared-video-sources.js`，冗余副本保留在源目录中，但不再进入发布包。不同剪辑、字幕版本与独立镜头片段不合并。

腾讯云继续发布完整 `build/`，视频直接由本站提供。GitHub Pages 通过 `scripts/build-pages.mjs` 生成 `build-pages/`，保留全部页面、图片与交互；较大的 AI 成片及其镜头视频复用腾讯云正式域名 `https://yangwenxiang.com/` 下的原文件 HTTPS 地址，并附带本次发布版本参数，支持 Range 请求与原时间点播放。此步骤不转码、不降低图片或视频画质，不再因整站超过 1 GB 而跳过 GitHub 更新。`pages-media.json` 与部署清单记录每个共享视频的大小、摘要及共用地址。
