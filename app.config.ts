import type { ConfigContext, ExpoConfig } from 'expo/config';
import { appConfig } from './config/app.ts';

/**
 * App name and app ID come ONLY from config/app.ts (OD-02):
 * - normal and CI builds  -> "WPT 202 - A Dev", in.whitepixeltechnologies.wpt202a.dev
 * - APP_VARIANT=release   -> "WPT 202 - A", in.whitepixeltechnologies.wpt202a (company machines only)
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const isRelease = process.env.APP_VARIANT === 'release';
  const appId = isRelease ? appConfig.releaseAppId : appConfig.developmentAppId;
  return {
    ...config,
    name: isRelease ? appConfig.appName : appConfig.developmentAppName,
    slug: config.slug ?? 'Wpt-202',
    ios: { ...(config.ios ?? {}), bundleIdentifier: appId },
    android: { ...(config.android ?? {}), package: appId },
  };
};
