import { appConfig as canonicalAppConfig } from '../../config/app';
import { appConfig as rootAppConfig } from '../../appConfig';

describe('canonical app config', () => {
  it('keeps the root module as a pure re-export', () => {
    expect(rootAppConfig).toBe(canonicalAppConfig);
  });

  it('preserves the development Android application id', () => {
    expect(canonicalAppConfig.developmentAndroidApplicationId).toBe(
      'in.whitepixeltechnologies.wpt202a.dev',
    );
  });
});
