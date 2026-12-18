'use strict';

const { contextBridge, ipcRenderer } = require('electron');

let fullscreen = false;
ipcRenderer.on('starpost:screen', (_event, value) => {
  fullscreen = Boolean(value);
  window.dispatchEvent(new CustomEvent('starpostfullscreenchange', { detail: fullscreen }));
});

// 仅允许游戏切换窗口和退出。朗读由浏览器调用系统语音。
contextBridge.exposeInMainWorld('StarPostNative', {
  toggleFullscreen: () => ipcRenderer.send('starpost:toggle'),
  isFullscreen: () => fullscreen,
  quit: () => ipcRenderer.send('starpost:quit')
});
