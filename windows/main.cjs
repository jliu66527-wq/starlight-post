'use strict';

const { app, BrowserWindow, dialog, ipcMain, Menu, protocol, screen, session } = require('electron');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { files, policy } = require('./manifest.json');

const home = 'starpost://game/index.html';
const gameFiles = new Map(Object.entries(files));
let win;

// 标准域名让存档不随程序所在目录改变。协议只解析包内清单中的资源。
app.enableSandbox();
protocol.registerSchemesAsPrivileged([{
  scheme: 'starpost',
  privileges: { standard: true, secure: true, supportFetchAPI: true }
}]);

async function serve(request) {
  try {
    const url = new URL(request.url);
    const name = decodeURIComponent(url.pathname.slice(1));
    if (request.method !== 'GET' || url.protocol !== 'starpost:' || url.host !== 'game' ||
        url.username || url.password || !gameFiles.has(name)) {
      return new Response(null, { status: 403 });
    }
    const contents = await readFile(path.join(__dirname, 'game', name));
    return new Response(contents, {
      headers: {
        'Content-Type': gameFiles.get(name),
        'Content-Security-Policy': policy,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store'
      }
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}

async function start() {
  Menu.setApplicationMenu(null);
  protocol.handle('starpost', serve);
  const store = session.defaultSession;
  store.setPermissionCheckHandler(() => false);
  store.setPermissionRequestHandler((_contents, _permission, reply) => reply(false));
  store.on('will-download', event => event.preventDefault());
  store.webRequest.onBeforeRequest(({ url }, reply) => {
    const local = url.startsWith('starpost://game/') || url.startsWith('data:') || url.startsWith('blob:');
    reply({ cancel: !local });
  });

  const size = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.floor(Math.min(1440, size.width * .94, (size.height - 64) * 16 / 9));
  win = new BrowserWindow({
    title: '星星小邮差',
    icon: path.join(__dirname, 'icon.png'),
    show: false, useContentSize: true,
    width, height: Math.round(width * 9 / 16),
    minWidth: 640, minHeight: 360,
    backgroundColor: '#68caff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      webSecurity: true, webviewTag: false, devTools: false, spellcheck: false
    }
  });
  const page = win.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  for (const eventName of ['will-frame-navigate', 'will-redirect', 'will-attach-webview']) {
    page.on(eventName, event => event.preventDefault());
  }

  // 只接收来自游戏主框架的消息，既不暴露文件系统，也不允许执行任意 IPC。
  function trusted(event) {
    return event.sender === page && event.senderFrame === page.mainFrame &&
      event.senderFrame?.url === home;
  }
  const toggle = () => win.setFullScreen(!win.isFullScreen());
  const notify = () => page.send('starpost:screen', win.isFullScreen());
  ipcMain.on('starpost:toggle', event => { if (trusted(event)) toggle(); });
  ipcMain.on('starpost:quit', event => { if (trusted(event)) app.quit(); });
  page.on('before-input-event', (event, input) => {
    if (input.key !== 'F11') return;
    event.preventDefault();
    if (input.type === 'keyDown' && !input.isAutoRepeat) toggle();
  });
  win.on('enter-full-screen', notify);
  win.on('leave-full-screen', notify);
  win.once('ready-to-show', () => win.show());
  await win.loadURL(home);
  notify();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win || win.isDestroyed()) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(start).catch(() => {
    dialog.showErrorBox('星星小邮差', '游戏未能启动，请将整个压缩包解压到新文件夹后重新打开。');
    app.quit();
  });
}
