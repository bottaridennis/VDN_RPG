const { app, BrowserWindow, Menu, shell } = require('electron'); const path = require('node:path');
// Il gioco è tutto sul disco: il runtime non deve contattare nessuno (dizionari, aggiornamenti di componenti).
for (const [k, v] of [['disable-background-networking'], ['disable-component-update'], ['no-proxy-server'], ['host-resolver-rules', 'MAP * ~NOTFOUND']]) app.commandLine.appendSwitch(k, v);
app.setName('Le Valli di Nebbia'); if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const w = new BrowserWindow({ width: 1440, height: 860, minWidth: 900, minHeight: 560, backgroundColor: '#0c0e10', title: 'Le Valli di Nebbia', webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; }); w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); } });
  w.loadFile(path.join(__dirname, '../dist/index.html'));
});
app.on('window-all-closed', () => app.quit());
