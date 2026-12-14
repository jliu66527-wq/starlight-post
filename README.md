# 星光邮局 · 小兔的森林之旅

![星光邮局](images/title.webp)

一款为 5 岁左右儿童设计的原创森林益智游戏。包含 6 个地点、36 个关卡和亲子音乐信玩法，练习找规律、顺序记忆、语言理解与路线规划。

**在线试玩：<https://jliu66527-wq.github.io/starlight-post/>**

## 先玩一局

打开上面的在线试玩链接，或下载后直接打开 `game.html`。初次点击后开启音频。首页的兔子会打招呼，红邮筒会打开森林地图。小喇叭能重听，灯泡会高亮线索。建议第一次陪孩子送完松果树屋这一封信，用“你刚才是怎么知道的？”鼓励他讲出自己的发现。没有计时、扣分和连胜压力。

音乐信可以两个人共用一台设备轮流玩。先点两朵花，按「交给对方接唱」。下一位听完依次点亮花朵。每封信最多八个音，写新信时按下第一个音才会覆盖旧曲。存档只保留最近一首。

- 在主页的「家长角」自由选关，长按确认两秒才会清空星星、邮票和音乐信。在设置中可调语音、音乐、音效、减少动画以及每十五分钟休息提醒。
- 鼠标或触控可完成所有玩法。方向键用于移动选择，回车或空格确认，Esc 返回。走格子时可以直接用方向键。不同系统的手柄映射需要单独测试。
- 关卡完成后立即保存。浏览器按所用浏览器、用户及文件位置保存。移动 HTML、清理网站数据或使用隐私窗口可能造成进度不可用。各平台保留独立存档。Mac 另用应用偏好保存副本。
- 游戏不需要联网或登录。普通话旁白为预先合成的本地音轨，解码异常时尝试系统朗读。浏览器限制音频时先点一次页面。若本机安全提示阻止打开桌面版，可直接用 HTML 版试玩。

## 源码结构

| 文件 | 作用 |
|---|---|
| index.html、style.css、game.js | 画面、横竖屏布局、输入、题型、存档和亲子音乐信 |
| levels.js、extra-lines.json | 六站剧情、关卡和额外台词 |
| stickers.js、images | 二十四个 SVG 物件及角色、六张 WebP 插画 |
| sound.js、audio/voices.js | 原创 Web Audio 配乐和效果音、内嵌 MP3 语音字典 |
| art.cjs、texture.py、keyart.py | 重绘场景、添加纹理及输出商店美术图 |
| build.cjs、desktop、windows | 单文件构建与两个桌面外壳 |
| test-levels.cjs、test-game.cjs、test-layout.cjs | 关卡数据、浏览器全流程和竖屏测试 |

## 构建

游戏成品打开即玩。修改源码后使用 Node.js 22 和 npm，在本目录执行以下命令。文件夹中有自己的 package.json 和锁文件。

```sh
npm ci --prefix . --registry=https://registry.npmmirror.com
npm test
npm run build
```

离线构建将 Tailwind CSS 3、Font Awesome 4.7 与图像、音频、脚本全部内联到 game.html。仓库根目录的 index.html 与 game.html 内容相同，用于 GitHub Pages。index.dev.html 是引用源码和 CDN 的开发入口。未使用数据库或项目服务器。

### Mac

在安装 Xcode 命令行工具的 Apple 芯片 Mac 上执行 `sh desktop/build.sh`。产物为 desktop/星光邮局.app，本地临时签名。全屏可用窗口绿点或 Control + Command + F。主程序是 Swift、AppKit 和 WKWebView。

### Windows

在 Windows、macOS 或 Linux 上运行 `python3 windows/build.py`，需要 Python 3.10+。Windows 可将 python3 换为 py -3。脚本下载固定的 Electron 45.7.0 x64 运行时，使用 SHA-256 校验，通过后写出 windows/StarlightPost-Windows.zip。也可预先将对应版本的官方 Electron 压缩包放在 windows 文件夹。解压整个成品目录后运行 StarlightPost.exe。F11 或 Alt + Enter 全屏，Alt + F4 退出。此版本未经 Windows 真机验证。

### 可选的扩展流程

- 浏览器自动化需本机 Chrome 和 Playwright，通过 CHROME_PATH 指定 Chrome 可执行文件。可在独立副本内运行 `npm install --prefix . --no-save --package-lock=false playwright@1.62.1 @napi-rs/canvas --registry=https://registry.npmmirror.com`。随后使用 `node test-game.cjs`、`node test-layout.cjs`。浏览器测试以独立的临时配置进行，不读取日常配置。测试截图写入工作目录。
- 现成图像已随包提供，不需要重新生成。重绘时另需 @napi-rs/canvas、Python Pillow 和 NumPy。运行 `node art.cjs forest main logo village`，再运行 `python3 texture.py bunny title box charm forest village`。运行 `python3 keyart.py` 导出商店和库图。
- 现成配音无需模型。补录前参照 make_audio.py 顶部的模型路径与依赖说明，运行 `python3 make_audio.py --update`。角色对话与物品名称变动后应校听新版，再打包网页与桌面版。
- shoot.cjs 和 trailer.cjs 用于从实际游戏抓取画面。预告片录制还需 FFmpeg，文件分别为 film.mp4 和 film.webm。将两路轨道合成，发布前核对音画同步和点击节奏。
- 代码称谓与资源引用使用 UTF-8。所有外部依赖请查阅相应许可证。Electron 运行时许可随 Windows 包分发。提交商店前的核查事项见商店素材包。
