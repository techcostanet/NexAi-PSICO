export interface AppVersionInfo {
  version: string;
  buildDate: string;
  environment: string;
}

export const APP_VERSION_INFO: AppVersionInfo = {
  version: '1.0.15',
  buildDate: '2026-12-05T13:07:00.000Z',
  environment: 'production',
};

export const APP_VERSION = APP_VERSION_INFO.version;
