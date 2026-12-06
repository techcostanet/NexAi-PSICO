export interface AppVersionInfo {
  version: string;
  buildDate: string;
  environment: string;
}

export const APP_VERSION_INFO: AppVersionInfo = {
  version: '1.0.23',
  buildDate: '2026-12-06T17:45:00.000Z',
  environment: 'production',
};

export const APP_VERSION = APP_VERSION_INFO.version;
