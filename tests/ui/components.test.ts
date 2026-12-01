import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import {
  AppText,
  PrimaryButton,
  SecondaryButton,
  TimePicker,
} from '../../src/ui/components';
import { ThemeProvider } from '../../src/ui/theme';
import { textStyles } from '../../src/ui/theme/typography';
import { colors } from '../../src/ui/theme/tokens';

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
    Pressable,
    useColorScheme: () => 'light',
  };
});

function findText(instance: TestRenderer.ReactTestInstance) {
  return instance.findAll((node) => (node.type as unknown) === 'Text')[0];
}

function findPressable(instance: TestRenderer.ReactTestInstance, testID: string) {
  return instance.findAll(
    (node) =>
      (node.type as unknown) === 'Pressable' && node.props.testID === testID,
  )[0];
}

function renderWithTheme(element: React.ReactElement) {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      React.createElement(ThemeProvider, null, element),
    );
  });
  return renderer;
}

describe('G3 shared components', () => {
  it('renders AppText with the Nunito timer style and theme tone', () => {
    const tree = renderWithTheme(
      React.createElement(
        AppText,
        { variant: 'timer', tone: 'accent', testID: 'timer' },
        '00:09',
      ),
    );
    const text = findText(tree.root.findByProps({ testID: 'timer' }));

    expect(text.props.style).toEqual(
      expect.arrayContaining([textStyles.timer, { color: colors.day.accent }]),
    );
  });

  it('calls onPress and exposes a button role with a disabled state', () => {
    const onPress = jest.fn();
    const tree = renderWithTheme(
      React.createElement(PrimaryButton, {
        label: 'Start',
        onPress,
        disabled: false,
        testID: 'start',
      }),
    );
    const button = findPressable(tree.root, 'start');

    expect(button.props.accessibilityRole).toBe('button');
    expect(button.props.accessibilityState).toEqual({ disabled: false });

    act(() => button.props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disables SecondaryButton without calling onPress', () => {
    const onPress = jest.fn();
    const tree = renderWithTheme(
      React.createElement(SecondaryButton, {
        label: 'Take a pass',
        onPress,
        disabled: true,
        testID: 'pass',
      }),
    );
    const button = findPressable(tree.root, 'pass');

    expect(button.props.accessibilityState).toEqual({ disabled: true });
    expect(button.props.disabled).toBe(true);
  });

  it('localizes the TimePicker step symbols and wraps at the limits', () => {
    const onChange = jest.fn();
    const tree = renderWithTheme(
      React.createElement(TimePicker, {
        value: { hour: 23, minute: 59 },
        onChange,
        testID: 'clock',
      }),
    );

    const hourUp = findPressable(tree.root, 'clock-hour-up');
    const hourDown = findPressable(tree.root, 'clock-hour-down');

    expect(findText(hourUp).props.children).toBe('+');
    expect(findText(hourDown).props.children).toBe('\u2212');

    act(() => hourUp.props.onPress());
    expect(onChange).toHaveBeenCalledWith({ hour: 0, minute: 59 });

    act(() => hourDown.props.onPress());
    expect(onChange).toHaveBeenCalledWith({ hour: 22, minute: 59 });
  });
});
