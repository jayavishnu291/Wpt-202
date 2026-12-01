import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { router, useLocalSearchParams } from 'expo-router';
import FocusResultScreen from '../../src/app/focus/result';
import FocusRunningScreen from '../../src/app/focus/running';
import { finishFocusSession } from '../../src/services/data';
import { completeFocusSession } from '../../src/services/homeService';
import { ThemeProvider } from '../../src/ui/theme';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const originalConsoleError = console.error;
beforeAll(() => {
  console.error = (...args: unknown[]) => {
    if (
      typeof args[0] === 'string' &&
      args[0].includes('react-test-renderer is deprecated')
    ) {
      return;
    }
    originalConsoleError(...args);
  };
});
afterAll(() => {
  console.error = originalConsoleError;
});

jest.mock('@expo-google-fonts/nunito', () => ({
  Nunito_400Regular: 1,
  Nunito_600SemiBold: 2,
  Nunito_700Bold: 3,
  Nunito_800ExtraBold: 4,
  useFonts: () => [true, null],
}));

jest.mock('react-native', () => {
  const ReactModule = jest.requireActual('react') as typeof React;

  const host = (name: string) => {
    const Component = ({ children, ...props }: any) =>
      ReactModule.createElement(name, props, children);
    Component.displayName = name;
    return Component;
  };

  const Pressable = ({ children, ...props }: any) =>
    ReactModule.createElement(
      'Pressable',
      props,
      typeof children === 'function' ? children({ pressed: false }) : children,
    );

  return {
    StyleSheet: { create: (styles: unknown) => styles },
    Text: host('Text'),
    View: host('View'),
    ScrollView: host('ScrollView'),
    TextInput: host('TextInput'),
    Modal: host('Modal'),
    Pressable,
    Platform: { OS: 'android' },
    AppState: {
      addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    },
    BackHandler: {
      addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    },
    AccessibilityInfo: {
      isReduceMotionEnabled: jest.fn(() => Promise.resolve(false)),
      addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    },
    useColorScheme: () => 'light',
    useWindowDimensions: () => ({ width: 400, height: 800 }),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactModule = jest.requireActual('react') as typeof React;
  return { SafeAreaView: ({ children, ...props }: any) =>
    ReactModule.createElement('SafeAreaView', props, children) };
});

jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Light: 1 },
  impactAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('../../src/ui/focus/FocusFlowerCanvas', () => ({
  FocusFlowerCanvas: () => null,
}));

jest.mock('../../src/services/homeService', () => ({
  completeFocusSession: jest.fn(),
}));

jest.mock('../../src/services/data', () => ({
  finishFocusSession: jest.fn(() => Promise.resolve()),
  toLocalISOString: jest.fn(() => '2026-12-01T09:25:00.000Z'),
}));

function findPressable(instance: TestRenderer.ReactTestInstance, testID: string) {
  return instance.findAll(
    (node) =>
      (node.type as unknown) === 'Pressable' && node.props.testID === testID,
  )[0];
}

function flattenStyle(style: any): Record<string, unknown> {
  const resolved = typeof style === 'function' ? style({ pressed: false }) : style;
  const list = Array.isArray(resolved) ? resolved : [resolved];
  return Object.assign({}, ...list.filter(Boolean));
}

function renderScreen(Screen: React.ComponentType) {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      React.createElement(ThemeProvider, null, React.createElement(Screen)),
    );
  });
  return renderer;
}

describe('G5 focus screens', () => {
  let tree: TestRenderer.ReactTestRenderer | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (tree) {
      act(() => tree!.unmount());
      tree = undefined;
    }
  });

  it('updates Home once and navigates to the garden after a bloom', () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      result: 'bloom',
      seed: '42',
      duration: '25',
    });

    tree = renderScreen(FocusResultScreen);

    expect(
      tree.root.findAll((node) => (node.type as unknown) === 'ScrollView').length,
    ).toBeGreaterThan(0);
    expect(completeFocusSession).toHaveBeenCalledTimes(1);
    expect(completeFocusSession).toHaveBeenCalledWith(25);

    const gardenButton = findPressable(tree.root, 'focus-result-garden');
    act(() => gardenButton.props.onPress());
    expect(router.replace).toHaveBeenCalledWith('/(tabs)');
  });

  it('does not add focus minutes for a bud and offers another session', () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      result: 'bud',
      seed: '42',
      duration: '25',
    });

    tree = renderScreen(FocusResultScreen);

    expect(completeFocusSession).not.toHaveBeenCalled();

    const againButton = findPressable(tree.root, 'focus-result-again');
    expect(againButton).toBeDefined();
    act(() => againButton.props.onPress());
    expect(router.replace).toHaveBeenCalledWith('/focus/setup');
  });

  it('allows only one pass placeholder and records that it was used', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      duration: '25',
      seed: '42',
      sessionId: 'session-2',
      startAt: '2026-12-01T09:00:00.000Z',
      remaining: '1500',
    });

    tree = renderScreen(FocusRunningScreen);

    const passButton = findPressable(tree.root, 'focus-take-pass');
    expect(passButton.props.accessibilityState).toEqual({ disabled: false });
    act(() => passButton.props.onPress());

    const disabledPassButton = findPressable(tree.root, 'focus-take-pass');
    expect(disabledPassButton.props.accessibilityState).toEqual({ disabled: true });
    expect(disabledPassButton.props.disabled).toBe(true);

    const giveUpButton = findPressable(tree.root, 'focus-give-up');
    act(() => giveUpButton.props.onPress());
    const confirmButton = findPressable(tree.root, 'focus-give-up-confirm');
    await act(async () => {
      confirmButton.props.onPress();
    });

    expect(finishFocusSession).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'session-2', result: 'bud', passUsed: true }),
    );
  });

  it('declares 48dp targets for focus controls', () => {
    const previousDev = (globalThis as any).__DEV__;
    (globalThis as any).__DEV__ = true;
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      duration: '25',
      seed: '42',
      sessionId: 'session-3',
      startAt: '2026-12-01T09:00:00.000Z',
      remaining: '1500',
    });

    try {
      tree = renderScreen(FocusRunningScreen);

      const chip = tree.root.findAll(
        (node) => (node.type as unknown) === 'Pressable' &&
          node.props.accessibilityRole === 'togglebutton',
      )[0];
      const chipStyle = flattenStyle(chip.props.style);
      expect(chipStyle.minHeight).toBe(48);
      expect(chipStyle.minWidth).toBe(48);

      for (const testID of ['focus-take-pass', 'focus-give-up']) {
        const control = findPressable(tree.root, testID);
        const style = flattenStyle(control.props.style);
        expect(style.minHeight).toBeGreaterThanOrEqual(48);
      }

      const giveUpButton = findPressable(tree.root, 'focus-give-up');
      act(() => giveUpButton.props.onPress());
      const confirmButton = findPressable(tree.root, 'focus-give-up-confirm');
      const confirmStyle = flattenStyle(confirmButton.props.style);
      expect(confirmStyle.minHeight).toBeGreaterThanOrEqual(48);
      expect(confirmStyle.minWidth).toBeGreaterThanOrEqual(48);
    } finally {
      (globalThis as any).__DEV__ = previousDev;
    }
  });

  it('persists one bud outcome when the person confirms giving up', async () => {
    (useLocalSearchParams as jest.Mock).mockReturnValue({
      duration: '25',
      seed: '42',
      sessionId: 'session-1',
      startAt: '2026-12-01T09:00:00.000Z',
      remaining: '1500',
    });

    tree = renderScreen(FocusRunningScreen);

    expect(
      tree.root.findAll((node) => (node.type as unknown) === 'ScrollView').length,
    ).toBeGreaterThan(0);
    const giveUpButton = findPressable(tree.root, 'focus-give-up');
    act(() => giveUpButton.props.onPress());

    const confirmButton = findPressable(tree.root, 'focus-give-up-confirm');
    await act(async () => {
      confirmButton.props.onPress();
    });

    expect(finishFocusSession).toHaveBeenCalledTimes(1);
    expect(finishFocusSession).toHaveBeenCalledWith({
      id: 'session-1',
      endAt: '2026-12-01T09:25:00.000Z',
      result: 'bud',
      passUsed: false,
    });
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/focus/result',
      params: { result: 'bud', seed: '42', duration: '25' },
    });
  });
});
