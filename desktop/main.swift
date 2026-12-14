import AppKit
import WebKit

private let gameName = "星光邮局"
private let saveKey = "starlight-post-v1"
private let background = NSColor(srgbRed: 0.035, green: 0.11, blue: 0.18, alpha: 1)

@MainActor
final class GameDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate,
                          WKNavigationDelegate, WKScriptMessageHandler {
    private var window: NSWindow!
    private var webView: WKWebView!
    private var keyMonitor: Any?
    private var fullscreenItem: NSMenuItem!
    private var changingFullscreen = false
    private let gameURL = Bundle.main.url(forResource: "game", withExtension: "html")

    func applicationDidFinishLaunching(_ notification: Notification) {
        createMenus()
        guard let gameURL else {
            reportError("找不到游戏文件，请重新复制完整的「星光邮局」应用。")
            return
        }

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        let controller = config.userContentController
        controller.add(self, name: "fullscreen")
        controller.add(self, name: "saveGame")

        let frame = NSScreen.main?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1280, height: 800)
        let width = floor(min(1440, frame.width * 0.90, frame.height * 0.86 * 1.6))
        let size = NSRect(x: 0, y: 0, width: width, height: floor(width / 1.6))
        window = NSWindow(contentRect: size, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = gameName
        window.contentMinSize = NSSize(width: 640, height: 400)
        window.collectionBehavior = [.fullScreenPrimary, .managed]
        window.backgroundColor = background
        window.appearance = NSAppearance(named: .darkAqua)
        window.isReleasedWhenClosed = false
        window.delegate = self

        webView = WKWebView(frame: size, configuration: config)
        webView.underPageBackgroundColor = background
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.allowsMagnification = false
        window.contentView = webView
        window.center()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(webView)
        NSApp.activate(ignoringOtherApps: true)

        // 只捕获应用收到的 F11，不修改系统键盘快捷键。
        keyMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            guard let self, event.window === self.window,
                  event.charactersIgnoringModifiers == "\u{F70E}",
                  event.modifierFlags.intersection([.command, .control, .option, .shift]).isEmpty
            else { return event }
            if !event.isARepeat { self.toggleFullscreen() }
            return nil
        }
        preparePage()
        webView.loadFileURL(gameURL, allowingReadAccessTo: gameURL)
    }

    private func createMenus() {
        let menuBar = NSMenu()
        let appMenu = NSMenu(title: gameName)
        menuBar.addItem(withTitle: gameName, action: nil, keyEquivalent: "").submenu = appMenu
        appMenu.addItem(withTitle: "关于" + gameName,
                        action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "隐藏" + gameName,
                        action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "退出" + gameName,
                        action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let windowMenu = NSMenu(title: "窗口")
        menuBar.addItem(withTitle: "窗口", action: nil, keyEquivalent: "").submenu = windowMenu
        windowMenu.addItem(withTitle: "最小化", action: #selector(NSWindow.performMiniaturize(_:)),
                           keyEquivalent: "m")
        fullscreenItem = windowMenu.addItem(withTitle: "进入全屏", action: #selector(toggleFullscreen),
                                            keyEquivalent: "f")
        fullscreenItem.keyEquivalentModifierMask = [.control, .command]
        fullscreenItem.target = self
        windowMenu.addItem(withTitle: "关闭窗口", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        NSApp.mainMenu = menuBar
    }

    @objc private func toggleFullscreen() {
        guard !changingFullscreen else { return }
        window.toggleFullScreen(nil)
    }

    private var isFullscreen: Bool { window.styleMask.contains(.fullScreen) }

    func windowWillEnterFullScreen(_ notification: Notification) { changingFullscreen = true }
    func windowWillExitFullScreen(_ notification: Notification) { changingFullscreen = true }
    func windowDidEnterFullScreen(_ notification: Notification) { syncFullscreen() }
    func windowDidExitFullScreen(_ notification: Notification) { syncFullscreen() }
    func windowDidFailToEnterFullScreen(_ window: NSWindow) { syncFullscreen() }
    func windowDidFailToExitFullScreen(_ window: NSWindow) { syncFullscreen() }

    private func syncFullscreen() {
        changingFullscreen = false
        fullscreenItem.title = isFullscreen ? "退出全屏" : "进入全屏"
        webView.evaluateJavaScript("""
            window.desktopFullscreen = \(isFullscreen);
            window.dispatchEvent(new CustomEvent('desktopfullscreenchange', {detail: window.desktopFullscreen}));
            """, completionHandler: nil)
    }

    // WebKit 正常使用 localStorage。额外按应用 ID 保留副本，移动应用后也能读档。
    private func preparePage() {
        let saved = UserDefaults.standard.string(forKey: saveKey)
        let literal = (try? JSONEncoder().encode(saved)).map { String(decoding: $0, as: UTF8.self) } ?? "null"
        let script = WKUserScript(source: """
            window.desktopSave = \(literal);
            window.desktopFullscreen = \(isFullscreen);
            window.addEventListener('contextmenu', event => event.preventDefault());
            """, injectionTime: .atDocumentStart, forMainFrameOnly: true)
        let controller = webView.configuration.userContentController
        controller.removeAllUserScripts()
        controller.addUserScript(script)
    }

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.webView === webView,
              let body = message.body as? String else { return }
        switch message.name {
        case "fullscreen" where body == "toggle":
            toggleFullscreen()
        case "saveGame":
            if body.isEmpty {
                UserDefaults.standard.removeObject(forKey: saveKey)
            } else {
                guard body.utf8.count <= 256 * 1024,
                      let data = body.data(using: .utf8),
                      (try? JSONSerialization.jsonObject(with: data)) is [String: Any] else { return }
                UserDefaults.standard.set(body, forKey: saveKey)
            }
            preparePage()
        default:
            break
        }
    }

    // 游戏资源已内嵌，窗口仅能浏览包内这一个本地文件。
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let gameURL, navigationAction.targetFrame?.isMainFrame == true,
              let target = navigationAction.request.url, target.isFileURL,
              target.resolvingSymlinksInPath().path == gameURL.resolvingSymlinksInPath().path else {
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard let gameURL else { return }
        preparePage()
        webView.loadFileURL(gameURL, allowingReadAccessTo: gameURL)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        reportError("无法读取游戏文件，请检查应用是否完整。")
    }

    private func reportError(_ detail: String) {
        let alert = NSAlert()
        alert.messageText = gameName
        alert.informativeText = detail
        alert.addButton(withTitle: "退出")
        alert.runModal()
        NSApp.terminate(nil)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationWillTerminate(_ notification: Notification) {
        if let keyMonitor { NSEvent.removeMonitor(keyMonitor) }
        webView?.configuration.userContentController.removeAllScriptMessageHandlers()
    }
}

@main
struct StarlightPost {
    @MainActor
    static func main() {
        let app = NSApplication.shared
        let delegate = GameDelegate()
        app.setActivationPolicy(.regular)
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }
}
