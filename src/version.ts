export interface AppVersionInfo {
  version: string;
  buildDate: string;
  environment: string;
}

export const APP_VERSION_INFO: AppVersionInfo = {
  version: '1.0.14',
  buildDate: '2026-12-05T12:36:01.236Z',
  environment: 'production',
};

export const APP_VERSION = APP_VERSION_INFO.version;
