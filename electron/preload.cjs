const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
    openPreview: (content) => ipcRenderer.send('open-preview', content),
    openDiff: (original, modified) => ipcRenderer.send('open-diff', original, modified),
    onUpdateContent: (callback) => ipcRenderer.on('update-content', callback),
    onUpdateDiff: (callback) => ipcRenderer.on('update-diff', callback),
    openFile: (path) => ipcRenderer.invoke('dialog:openFile', path),
    saveFile: (content) => ipcRenderer.invoke('dialog:saveFile', content),
    getRecentFiles: () => ipcRenderer.invoke('get-recent-files'),
    resizeWindow: (width, height) => ipcRenderer.send('resize-window', width, height),
    showMessageBox: (options) => ipcRenderer.invoke('dialog:showMessageBox', options),
    removeFromRecent: (filePath) => ipcRenderer.invoke('remove-from-recent', filePath)
})
