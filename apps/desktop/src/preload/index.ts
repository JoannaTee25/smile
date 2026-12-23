import { contextBridge } from 'electron';

const smileApi = {
  platform: process.platform,
  appVersion: '0.1.0',
};

contextBridge.exposeInMainWorld('smile', smileApi);
