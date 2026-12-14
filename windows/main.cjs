// 《星光邮局》Windows 宿主。只向页面提供一份本地 HTML，不暴露 IPC 或 Node。
'use strict'
const { app, BrowserWindow, Menu, protocol, session, screen } = require('electron')
const fs = require('node:fs')
const path = require('node:path')
const { gameScriptHashes } = require('./package.json')

// 固定来源让移动或更新游戏目录后的 localStorage 仍然可用。
const gameURL = 'starlight://post/game.html'
protocol.registerSchemesAsPrivileged([
  { scheme: 'starlight', privileges: { standard: true, secure: true } }
])
app.commandLine.appendSwitch('disable-background-networking')
app.setAppUserModelId('games.starlightpost.forest')
app.setName('StarlightPost')

function configureOfflineGame() {
  const html = fs.readFileSync(path.join(__dirname, 'game.html'))
  const policy = [
    "default-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
    "style-src 'unsafe-inline'", 'font-src data:', 'img-src data:', 'media-src data:',
    'script-src ' + gameScriptHashes.join(' ')
  ].join('; ')
  protocol.handle('starlight', request => {
    if (request.url !== gameURL || request.method !== 'GET') return new Response(null, { status: 404 })
    return new Response(html, { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': policy,
      'Cache-Control': 'no-store'
    } })
  })
  const store = session.defaultSession
  store.webRequest.onBeforeRequest(({ url }, done) => {
    done({ cancel: url !== gameURL && !url.startsWith('data:') })
  })
  store.setPermissionCheckHandler((_contents, permission) => permission === 'fullscreen')
  store.setPermissionRequestHandler((_contents, permission, done) => done(permission === 'fullscreen'))
  store.on('will-download', event => event.preventDefault())
}

let win
async function start() {
  configureOfflineGame()
  Menu.setApplicationMenu(null)
  const area = screen.getPrimaryDisplay().workAreaSize
  const width = Math.floor(Math.min(1440, area.width * 0.9, area.height * 0.86 * 1.6))
  win = new BrowserWindow({
    width, height: Math.floor(width / 1.6), useContentSize: true,
    minWidth: 640, minHeight: 400, backgroundColor: '#102644',
    title: '星光邮局', icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true,
      webviewTag: false, devTools: false, spellcheck: false
    }
  })
  const page = win.webContents
  page.setWindowOpenHandler(() => ({ action: 'deny' }))
  for (const event of ['will-navigate', 'will-frame-navigate', 'will-redirect', 'will-attach-webview']) {
    page.on(event, e => e.preventDefault())
  }
  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault()
      // 与游戏内的全屏按钮共享标准全屏状态。
      page.executeJavaScript(
        'document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()',
        true
      ).catch(() => {})
    } else if (input.alt && input.key === 'F4') {
      event.preventDefault()
      win.close()
    }
  })
  win.on('closed', () => { win = null })
  await win.loadURL(gameURL)
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(start).catch(error => {
    console.error('游戏启动失败', error)
    app.quit()
  })
}
