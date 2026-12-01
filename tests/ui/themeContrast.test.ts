import fs from 'node:fs';
import path from 'node:path';

import { colors, type ColorTheme } from '../../src/ui/theme/tokens';

function relativeLuminance(color: string): number {
  const hex = color.replace('#', '');
  const channels = [0, 2, 4].map((start) =>
    parseInt(hex.slice(start, start + 2), 16) / 255,
  );
  const linear = channels.map((channel) =>
    channel <= 0.03928
      ? channel / 12.92
      : Math.pow((channel + 0.055) / 1.055, 2.4),
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

const AA_TEXT_MINIMUM = 4.5;
const NON_TEXT_MINIMUM = 3;

function textPairs(palette: ColorTheme): [string, string, string][] {
  return [
    ['text on bg', palette.text, palette.bg],
    ['text on surface', palette.text, palette.surface],
    ['muted text on bg', palette.textSecondary, palette.bg],
    ['muted text on surface', palette.textSecondary, palette.surface],
    ['button label on accent', palette.onAccent, palette.accent],
    ['secondary text on surface', palette.accent, palette.surface],
    ['warning text on warning bg', palette.warningText, palette.warningBg],
    ['danger text on surface', palette.danger, palette.surface],
    ['disabled text on disabled bg', palette.disabledText, palette.disabledBg],
  ];
}

function nonTextPairs(palette: ColorTheme): [string, string, string][] {
  return [
    ['off control on bg', palette.controlOff, palette.bg],
    ['off control on surface', palette.controlOff, palette.surface],
  ];
}

describe.each([
  ['Day', colors.day],
  ['Night', colors.night],
])('%s theme contrast (AX-02)', (_name, palette) => {
  it.each(textPairs(palette))(
    '%s meets WCAG AA text contrast',
    (_label, foreground, background) => {
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(
        AA_TEXT_MINIMUM,
      );
    },
  );

  it.each(nonTextPairs(palette))(
    '%s meets WCAG non-text contrast',
    (_label, foreground, background) => {
      expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(
        NON_TEXT_MINIMUM,
      );
    },
  );
});

describe('semantic flower tokens', () => {
  it('defines every flower colour used by the focus canvases', () => {
    for (const palette of [colors.day, colors.night]) {
      for (const key of [
        'flowerStem',
        'flowerLeaf',
        'flowerSeed',
        'flowerBud',
      ] as const) {
        expect(palette[key]).toMatch(/^#[0-9A-F]{6}$/i);
      }
    }
  });

  it('keeps native and web flower artwork identical across themes', () => {
    for (const key of [
      'flowerStem',
      'flowerLeaf',
      'flowerSeed',
      'flowerBud',
    ] as const) {
      expect(colors.day[key]).toBe(colors.night[key]);
    }
  });
});

describe.each(['FocusFlowerCanvas.tsx', 'FocusFlowerCanvas.web.tsx'])(
  '%s flower colours',
  (fileName) => {
    it('uses semantic theme tokens instead of executable colour literals', () => {
      const source = fs.readFileSync(
        path.join(__dirname, '../../src/ui/focus', fileName),
        'utf8',
      );

      expect(source).not.toMatch(/#[0-9A-Fa-f]{3,8}\b/);
      expect(source).not.toMatch(/rgba?\(/);
      for (const token of [
        'flowerStem',
        'flowerLeaf',
        'flowerSeed',
        'flowerBud',
      ] as const) {
        expect(source).toContain(`theme.${token}`);
      }
    });
  },
);
