#import <AppKit/AppKit.h>
#import <AVFoundation/AVFoundation.h>
#import <WebKit/WebKit.h>

// 所有资源都位于应用包内。只向主页面开放有限的单向消息。
static NSString *const bridgeScript =
    @"(() => {"
     "  const send = (action, extra) => window.webkit.messageHandlers.starpost.postMessage({ action, ...extra });"
     "  let fullscreen = false;"
     "  window.addEventListener('starpostfullscreenchange', e => { fullscreen = !!e.detail; });"
     "  Object.defineProperty(window, 'StarPostNative', { value: Object.freeze({"
     "    speak: (text, rate = 1) => send('speak', {text, rate}),"
     "    stop: () => send('stop'),"
     "    toggleFullscreen: () => send('fullscreen'),"
     "    isFullscreen: () => fullscreen,"
     "    quit: () => send('quit')"
     "  }) });"
     "})();";

@interface StarPost : NSObject <NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler, WKNavigationDelegate>
@property(strong) NSWindow *window;
@property(strong) WKWebView *web;
@property(strong) NSURL *indexURL;
@property(strong) AVSpeechSynthesizer *speech;
@end

@implementation StarPost

- (void)installMenus {
    NSMenu *menu = [[NSMenu alloc] init];
    NSMenu *app = [[NSMenu alloc] initWithTitle:@"星星小邮差"];
    [menu addItemWithTitle:app.title action:nil keyEquivalent:@""].submenu = app;
    [app addItemWithTitle:@"关于星星小邮差" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [app addItem:[NSMenuItem separatorItem]];
    [app addItemWithTitle:@"隐藏星星小邮差" action:@selector(hide:) keyEquivalent:@"h"];
    [app addItemWithTitle:@"退出星星小邮差" action:@selector(terminate:) keyEquivalent:@"q"];

    NSMenu *view = [[NSMenu alloc] initWithTitle:@"显示"];
    [menu addItemWithTitle:view.title action:nil keyEquivalent:@""].submenu = view;
    [view addItemWithTitle:@"放大" action:@selector(enlargeGame:) keyEquivalent:@"="];
    [view addItemWithTitle:@"缩小" action:@selector(shrinkGame:) keyEquivalent:@"-"];
    [view addItemWithTitle:@"实际大小" action:@selector(resetZoom:) keyEquivalent:@"0"];
    [view addItem:[NSMenuItem separatorItem]];
    NSMenuItem *full = [view addItemWithTitle:@"切换全屏" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    full.keyEquivalentModifierMask = NSEventModifierFlagControl | NSEventModifierFlagCommand;

    NSMenu *window = [[NSMenu alloc] initWithTitle:@"窗口"];
    [menu addItemWithTitle:window.title action:nil keyEquivalent:@""].submenu = window;
    [window addItemWithTitle:@"最小化" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [window addItemWithTitle:@"关闭" action:@selector(performClose:) keyEquivalent:@"w"];
    NSApp.mainMenu = menu;
    NSApp.windowsMenu = window;
}

- (void)enlargeGame:(id)sender { self.web.pageZoom = MIN(1.5, self.web.pageZoom + 0.1); }
- (void)shrinkGame:(id)sender { self.web.pageZoom = MAX(0.7, self.web.pageZoom - 0.1); }
- (void)resetZoom:(id)sender { self.web.pageZoom = 1; }

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    [self installMenus];
    self.speech = [[AVSpeechSynthesizer alloc] init];
    self.indexURL = [NSBundle.mainBundle URLForResource:@"index" withExtension:@"html" subdirectory:@"game"];
    if (!self.indexURL) {
        NSAlert *alert = [[NSAlert alloc] init];
        alert.messageText = @"没有找到游戏画面";
        alert.informativeText = @"请重新解压完整的《星星小邮差》应用。";
        [alert runModal];
        [NSApp terminate:nil];
        return;
    }

    NSRect screen = NSScreen.mainScreen.visibleFrame;
    CGFloat width = floor(MIN(1280.0, MIN(screen.size.width * 0.94, (screen.size.height - 60) * 16 / 9)));
    NSRect frame = NSMakeRect(0, 0, width, floor(width * 9 / 16));
    NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable |
                              NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable;
    self.window = [[NSWindow alloc] initWithContentRect:frame styleMask:style backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"星星小邮差";
    self.window.releasedWhenClosed = NO;
    self.window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    self.window.delegate = self;
    self.window.contentMinSize = NSMakeSize(720, 405);
    [self.window center];

    WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
    config.websiteDataStore = WKWebsiteDataStore.defaultDataStore;
    config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    WKUserContentController *controller = config.userContentController;
    [controller addScriptMessageHandler:self name:@"starpost"];
    [controller addUserScript:[[WKUserScript alloc] initWithSource:bridgeScript
         injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    self.web = [[WKWebView alloc] initWithFrame:frame configuration:config];
    self.web.navigationDelegate = self;
    self.web.allowsBackForwardNavigationGestures = NO;
    self.window.contentView = self.web;
    [self.web loadFileURL:self.indexURL allowingReadAccessToURL:self.indexURL.URLByDeletingLastPathComponent];
    [self presentGame];
}

- (void)presentGame {
    [self.window makeKeyAndOrderFront:nil];
    [self.window makeFirstResponder:self.web];
    if (@available(macOS 14.0, *)) [NSApp activate];
    else [NSApp activateIgnoringOtherApps:YES];
}

- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
    decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    NSURL *url = action.request.URL;
    BOOL local = action.targetFrame.isMainFrame && url.isFileURL && [url.path isEqualToString:self.indexURL.path];
    decide(local ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView {
    [self.speech stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
    [webView reload];
}

- (void)syncFullscreen {
    BOOL full = (self.window.styleMask & NSWindowStyleMaskFullScreen) != 0;
    NSString *js = [NSString stringWithFormat:
        @"window.dispatchEvent(new CustomEvent('starpostfullscreenchange', { detail: %@ }));"
         "window.dispatchEvent(new Event('resize'));", full ? @"true" : @"false"];
    [self.web evaluateJavaScript:js completionHandler:nil];
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation { [self syncFullscreen]; }
- (void)windowDidEnterFullScreen:(NSNotification *)note { [self syncFullscreen]; }
- (void)windowDidExitFullScreen:(NSNotification *)note { [self syncFullscreen]; }

- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    if (!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]) return;
    NSDictionary *body = message.body;
    NSString *action = body[@"action"];
    if (![action isKindOfClass:NSString.class]) return;
    if ([action isEqualToString:@"speak"]) {
        NSString *text = body[@"text"];
        if (![text isKindOfClass:NSString.class] || !text.length || text.length > 512) return;
        NSNumber *rate = body[@"rate"];
        float factor = [rate isKindOfClass:NSNumber.class] ? rate.floatValue : 1.0f;
        AVSpeechUtterance *utterance = [AVSpeechUtterance speechUtteranceWithString:text];
        utterance.voice = [AVSpeechSynthesisVoice voiceWithLanguage:@"zh-CN"];
        utterance.rate = 0.45f * fminf(1.4f, fmaxf(0.7f, factor));
        utterance.pitchMultiplier = 1.06f;
        [self.speech stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
        [self.speech speakUtterance:utterance];
    } else if ([action isEqualToString:@"stop"]) {
        [self.speech stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
    } else if ([action isEqualToString:@"fullscreen"]) {
        [self.window toggleFullScreen:nil];
    } else if ([action isEqualToString:@"quit"]) {
        [NSApp terminate:nil];
    }
}

- (void)applicationDidResignActive:(NSNotification *)note {
    [self.speech stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }

- (void)applicationWillTerminate:(NSNotification *)note {
    [self.speech stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
    [self.web.configuration.userContentController removeScriptMessageHandlerForName:@"starpost"];
}

@end

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        __attribute__((objc_precise_lifetime)) StarPost *delegate = [[StarPost alloc] init];
        app.delegate = delegate;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        [app run];
    }
    return 0;
}
