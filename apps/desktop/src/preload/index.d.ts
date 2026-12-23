export interface SmileApi {
  platform: NodeJS.Platform;
  appVersion: string;
}

declare global {
  interface Window {
    smile?: SmileApi;
  }
}
