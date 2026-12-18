# 《星星小邮差》macOS 试玩版

解压 `星星小邮差-macOS.zip`，双击其中的应用。存档保存在当前 Mac 用户的应用数据中。浏览器版和 App 版的进度各自独立。

- **全屏**　点击窗口左上角的绿色按钮，或按 ⌃⌘F。
- **缩放**　可拖动窗口边缘，也可以从“显示”菜单放大、缩小或恢复实际大小。
- **退出**　按 ⌘Q 或关闭游戏窗口。

试玩包采用本地临时签名，未使用开发者 ID 签名和公证。传到其他 Mac 时，系统可能拦截。正式分发前需使用发行者自己的标识、证书和公证流程，并实测目标机型。

## 构建

在已安装 Xcode 命令行工具的 Mac 上，从项目目录执行下列命令。

```sh
bash desktop/build.sh
```

脚本用系统自带的 AppKit、WebKit、AVFoundation 与 clang 构建通用二进制，目标为 macOS 12 及以上的 Apple 芯片和 Intel Mac。脚本会在项目上一级目录生成或替换同名压缩包。若要指定网页目录和输出目录，可用 `bash desktop/build.sh . ./dist`。

构建过程只打包网页入口、同级脚本与样式和 `assets` 下的运行资源。它会移除入口中的远程脚本与样式链接，并在桌面版中限制页面加载外部资源。新增资源类型时，请更新 `build.sh` 的文件扩展名清单。更改版本号和应用标识前请检查 `Info.plist`，更改应用标识会影响已保存的进度。

## 网页与桌面的接口

桌面版在文档载入前提供 `window.StarPostNative`。浏览器版应先检查对象是否存在，再选择相应的平台功能。

| 方法 | 行为 |
| --- | --- |
| `speak(text, rate = 1)` | 中断上一句，用系统普通话语音朗读新句子。支持 0.7 至 1.4 倍速，单句最多 512 个 UTF-16 编码单元。 |
| `stop()` | 停止当前朗读。 |
| `toggleFullscreen()` | 在窗口与全屏间切换。 |
| `isFullscreen()` | 返回当前全屏状态。切换完成后，`window` 会收到 `starpostfullscreenchange` 事件，`event.detail` 为布尔值。 |
| `quit()` | 退出应用。 |

## 更换图标

构建默认采用随附的 `StarPost.icns`。如果需要调整图标，可编辑 `desktop/Icon.svg`，随后从项目目录执行以下命令。

```sh
mkdir -p dist/StarPost.iconset
xcrun clang -fobjc-arc desktop/icon.m -framework AppKit -o dist/icon
dist/icon desktop/Icon.svg dist/StarPost.iconset
iconutil -c icns -o desktop/StarPost.icns dist/StarPost.iconset
bash desktop/build.sh
```
