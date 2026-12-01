export type OnboardingRoute = '/onboarding' | '/(tabs)' | null;

export function getOnboardingRedirectTarget(
  onboardingDone: boolean,
  firstSegment: string | undefined,
): OnboardingRoute {
  const inOnboarding = firstSegment === 'onboarding';
  if (!onboardingDone && !inOnboarding) return '/onboarding';
  if (onboardingDone && inOnboarding) return '/(tabs)';
  return null;
}
