export type OnboardingRoute = '/onboarding' | '/(tabs)' | null;

const ALLOWED_ROOT_SEGMENTS = new Set([
  '(tabs)',
  'onboarding',
  'focus',
  'dev',
  '_sitemap',
  '+not-found',
]);

export function isAllowedRootSegment(segment: string | undefined): boolean {
  if (segment === undefined) return true;
  return ALLOWED_ROOT_SEGMENTS.has(segment);
}

export function getOnboardingRedirectTarget(
  onboardingDone: boolean,
  firstSegment: string | undefined,
): OnboardingRoute {
  const inOnboarding = firstSegment === 'onboarding';
  if (!onboardingDone && !inOnboarding) return '/onboarding';
  if (onboardingDone && inOnboarding) return '/(tabs)';
  return null;
}

export function getSafeRouteTarget(
  onboardingDone: boolean,
  firstSegment: string | undefined,
): OnboardingRoute {
  const gateTarget = getOnboardingRedirectTarget(onboardingDone, firstSegment);
  if (gateTarget) return gateTarget;
  if (!isAllowedRootSegment(firstSegment)) {
    return onboardingDone ? '/(tabs)' : '/onboarding';
  }
  return null;
}
