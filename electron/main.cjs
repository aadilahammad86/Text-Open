const { app, BrowserWindow, ipcMain, dialog } = require('electron')
const path = require('path')
const fs = require('fs')

let store;

// Dynamic import for ESM package
async function initStore() {
    const { default: Store } = await import('electron-store');
    store = new Store();
}

initStore();

function addToRecent(filePath) {
    if (!store) return;
    const recent = store.get('recentFiles', []);
    const newRecent = [filePath, ...recent.filter(f => f !== filePath)];
    store.set('recentFiles', newRecent);
    return newRecent;
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true
        },
        // Modern look
        backgroundColor: '#1e1e1e',
        titleBarStyle: 'hiddenInset',
        icon: path.join(__dirname, process.env.VITE_DEV_SERVER_URL ? '../public/icon.png' : '../dist/icon.png')
    })

    // Development vs Production
    if (process.env.VITE_DEV_SERVER_URL) {
        win.loadURL(process.env.VITE_DEV_SERVER_URL)
        // win.webContents.openDevTools()
    } else {
        // In production, file is in dist/index.html
        win.loadFile(path.join(__dirname, '../dist/index.html'))
    }
}

app.whenReady().then(() => {
    createWindow()

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow()
        }
    })
})

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit()
    }
})

ipcMain.on('open-preview', (event, content) => {
    const win = new BrowserWindow({
        width: 800,
        height: 600,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true
        },
        autoHideMenuBar: true,
        backgroundColor: '#ffffff'
    })

    const loadUrl = process.env.VITE_DEV_SERVER_URL
        ? `${process.env.VITE_DEV_SERVER_URL}#preview`
        : `file://${path.join(__dirname, '../dist/index.html')}#preview`

    win.loadURL(loadUrl)

    win.webContents.on('did-finish-load', () => {
        win.webContents.send('update-content', content)
    })
})

ipcMain.on('open-diff', (event, original, modified) => {
    const win = new BrowserWindow({
        width: 1000,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            nodeIntegration: false,
            contextIsolation: true
        },
        autoHideMenuBar: true,
        backgroundColor: '#1e1e1e'
    })

    const loadUrl = process.env.VITE_DEV_SERVER_URL
        ? `${process.env.VITE_DEV_SERVER_URL}#diff`
        : `file://${path.join(__dirname, '../dist/index.html')}#diff`

    win.loadURL(loadUrl)

    win.webContents.on('did-finish-load', () => {
        win.webContents.send('update-diff', original, modified)
    })
})

ipcMain.handle('dialog:openFile', async (event, path = null) => {
    if (path) {
        if (fs.existsSync(path)) {
            const data = fs.readFileSync(path, { encoding: 'utf-8' });
            const recent = addToRecent(path);
            return { content: data, filePath: path, recent };
        } else {
            return { error: 'File not found' };
        }
    }

    const { canceled, filePaths } = await dialog.showOpenDialog({
        properties: ['openFile']
    })
    if (canceled) {
        return
    } else {
        const data = fs.readFileSync(filePaths[0], { encoding: 'utf-8' })
        const recent = addToRecent(filePaths[0]);
        return { content: data, filePath: filePaths[0], recent }
    }
})

ipcMain.handle('dialog:saveFile', async (event, content) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        defaultPath: 'untitled.txt'
    })
    if (canceled) {
        return
    } else {
        fs.writeFileSync(filePath, content)
        addToRecent(filePath);
        return filePath
    }
})

ipcMain.handle('get-recent-files', async () => {
    if (!store) return [];
    return store.get('recentFiles', []);
})

ipcMain.handle('remove-from-recent', async (event, filePath) => {
    if (!store) return [];
    const recent = store.get('recentFiles', []);
    const newRecent = recent.filter(f => f !== filePath);
    store.set('recentFiles', newRecent);
    return newRecent;
})

ipcMain.handle('dialog:showMessageBox', async (event, options) => {
    return await dialog.showMessageBox(options);
})

ipcMain.on('resize-window', (event, width, height) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
        // Get current screen work area to prevent overflow
        const { screen } = require('electron');
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width: maxWidth, height: maxHeight } = primaryDisplay.workAreaSize;

        const newWidth = Math.min(width, maxWidth);
        const newHeight = Math.min(height, maxHeight);

        // Optional: animate: true
        win.setContentSize(Math.round(newWidth), Math.round(newHeight), true);
    }
})
