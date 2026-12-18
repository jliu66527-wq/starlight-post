# 《星星小邮差》Windows x64 试玩包

请先完整解压 `星星小邮差-Windows-x64.zip`，再双击 `StarPost/StarPost.exe`。保留同目录的运行库、语言包、许可证及资源。游戏使用本地资源，玩游戏时无需启动服务器或安装 Node.js。

- 用游戏里的全屏按钮或 F11 切换显示模式。按 Alt + F4 退出。
- 进度和设置保存在当前 Windows 用户的应用数据中，浏览器、Mac 版与 Windows 版不共用进度。
- 朗读使用浏览器的 `speechSynthesis`。能否朗读取决于运行时支持和本机可用的中文语音。打包过程不会复制、录制或下载语音。
- 这是在 macOS 上交叉打包的未签名试玩版。未在 Windows 设备上实测。窗口使用游戏图标，文件管理器中的程序图标仍为上游 Electron 图标。

## 从源码构建

在 `StarPost` 源码目录执行以下命令。使用 Python 3.9 或更高版本及 curl，无需 npm 依赖、Windows SDK 或 Wine。

```sh
python3 windows/build.py
```

默认在源码目录的上一级生成或替换同名压缩包。首次构建会下载约 151 MiB 的预编译运行时，优先使用 [npmmirror 镜像](https://npmmirror.com/mirrors/electron/45.8.1/)，备用来源是 [Electron 官方发布页](https://github.com/electron/electron/releases/tag/v45.8.1)。每次构建都用 [官方 SHA-256 清单](https://github.com/electron/electron/releases/download/v45.8.1/SHASUMS256.txt) 中固定的摘要检查运行时。要在离线设备重建，可以预先将完整运行时放在指定缓存目录，保持文件名不变。

```sh
python3 windows/build.py --cache ./build/cache --output ./build/星星小邮差-Windows-x64.zip
```

| 项目 | 固定值 |
| --- | --- |
| 运行时 | `electron-v45.8.1-win32-x64.zip` |
| SHA-256 | `79952d052efe63056a11e868b1261585222a2bad42591d92ee90e7c0e10d1178` |
| 程序入口 | `StarPost/StarPost.exe` |
| 网页入口 | `StarPost/resources/app/game/index.html` |

脚本按 [Electron 的预编译二进制打包说明](https://www.electronjs.org/docs/latest/tutorial/application-distribution) 保留运行库和许可文件，移除默认示例，重命名执行文件和对应的错误报告 DLL。游戏部分收录 `index.html`、同级 JS 和 CSS、`assets/` 下的已知类型，以及可选的 `THIRD_PARTY_NOTICES.txt`。窗口图标读取自 `desktop/StarPost.icns`。如增加新类型，请同步更新 `build.py` 中的 MIME 映射。

构建会检查入口引用、归档文件、CRC 与 Windows x64 的 PE 标识，验证成功才替换目标压缩包。更新运行时时，请同时更新版本号、官方校验值与本文的版本记录，重新检查打包结构。

## 桌面接口与发布检查

采用 [标准自定义协议](https://www.electronjs.org/docs/latest/api/protocol) `starpost://game/` 加载清单内的本地文件，存档使用固定来源下的 localStorage。渲染进程开启沙盒和上下文隔离，关闭 Node.js、外部导航、新窗口及下载。参见 [Electron 安全建议](https://www.electronjs.org/docs/latest/tutorial/security)。

通过 [contextBridge](https://www.electronjs.org/docs/latest/api/context-bridge) 提供 `window.StarPostNative.toggleFullscreen()`、`isFullscreen()` 和 `quit()`。全屏切换后，窗口收到 `starpostfullscreenchange` 事件，`event.detail` 是全屏状态。Windows 版沿用网页朗读机制。

发布前应用发行方标识和程序图标，按发行计划完成签名，并在目标 Windows 设备验证以下项目。

- [ ] 解压至带中文和空格的路径，断网启动和重启，检查界面、图标字体、配乐与进度。
- [ ] 测试有、无系统中文语音时的提示，确认静音和重听表现。
- [ ] 测试游戏按钮、F11、Alt + F4、切换窗口、不同缩放比例及双击重复启动。
- [ ] 走完全部关卡，检查收集内容和重启存档。更新版本后复查旧存档。
- [ ] 上传到 Steam 私有测试分支后，验证下载、启动、卸载重装及存档保留行为。
