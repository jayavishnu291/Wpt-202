import { getOnboardingRedirectTarget } from '../../src/domain/onboardingGate';

describe('onboarding gate', () => {
  it('routes fresh users to onboarding', () => {
    expect(getOnboardingRedirectTarget(false, '(tabs)')).toBe('/onboarding');
    expect(getOnboardingRedirectTarget(false, undefined)).toBe('/onboarding');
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
});
