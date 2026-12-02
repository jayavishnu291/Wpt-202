import {
  getOnboardingRedirectTarget,
  getSafeRouteTarget,
  isAllowedRootSegment,
} from '../../src/domain/onboardingGate';

describe('onboarding gate', () => {
  it('routes fresh users to onboarding', () => {
    expect(getOnboardingRedirectTarget(false, '(tabs)')).toBe('/onboarding');
    expect(getOnboardingRedirectTarget(false, undefined)).toBe('/onboarding');
    expect(getOnboardingRedirectTarget(false, 'focus')).toBe('/onboarding');
  });

  it('allows onboarding route when incomplete', () => {
    expect(getOnboardingRedirectTarget(false, 'onboarding')).toBeNull();
  });

  it('routes completed users to tabs', () => {
    expect(getOnboardingRedirectTarget(true, 'onboarding')).toBe('/(tabs)');
  });

  it('allows normal routes when completed', () => {
    expect(getOnboardingRedirectTarget(true, '(tabs)')).toBeNull();
    expect(getOnboardingRedirectTarget(true, 'focus')).toBeNull();
  });

  it('recovers invalid/stale routes safely', () => {
    expect(getSafeRouteTarget(false, 'unknown-route')).toBe('/onboarding');
    expect(getSafeRouteTarget(true, 'unknown-route')).toBe('/(tabs)');
    expect(isAllowedRootSegment('unknown-route')).toBe(false);
  });

  it('does not redirect allowed incomplete onboarding flow', () => {
    expect(getSafeRouteTarget(false, 'onboarding')).toBeNull();
  });

  it('keeps completed users on every registered root route', () => {
    expect(getSafeRouteTarget(true, '(tabs)')).toBeNull();
    expect(getSafeRouteTarget(true, 'focus')).toBeNull();
    expect(getSafeRouteTarget(true, 'dev')).toBeNull();
    expect(getSafeRouteTarget(true, '_sitemap')).toBeNull();
    expect(getSafeRouteTarget(true, '+not-found')).toBeNull();
    expect(getSafeRouteTarget(true, undefined)).toBeNull();
  });

  it('still gates incomplete users away from secondary root routes', () => {
    expect(getSafeRouteTarget(false, 'focus')).toBe('/onboarding');
    expect(getSafeRouteTarget(false, 'dev')).toBe('/onboarding');
  });
});
