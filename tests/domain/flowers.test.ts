import { rules } from '../../config/rules';
import {
  LARGE_MIN_MINUTES,
  MEDIUM_MIN_MINUTES,
  RARE_FLOWER_CHANCE,
  RARE_ONE_IN,
} from '../../src/domain/flowerTypes';
import { generateFlower, getSizeClass } from '../../src/domain/flowers';
import { FC6_DURATIONS } from '../../src/domain/gardenLayout';

describe('centralized flower rules', () => {
  it('reads size bands from rules.focus.flowerSizeBandsMinutes', () => {
    expect(MEDIUM_MIN_MINUTES).toBe(rules.focus.flowerSizeBandsMinutes[0]);
    expect(LARGE_MIN_MINUTES).toBe(rules.focus.flowerSizeBandsMinutes[1]);
  });

  it('reads the rare-flower fraction from rules.focus.rareFlowerChance', () => {
    expect(RARE_FLOWER_CHANCE).toEqual(rules.focus.rareFlowerChance);
    expect(RARE_ONE_IN).toBe(rules.focus.rareFlowerChance.denominator);
  });

  it('uses the configured size boundaries', () => {
    const [medium, large] = rules.focus.flowerSizeBandsMinutes;

    expect(getSizeClass(medium - 1)).toBe('small');
    expect(getSizeClass(medium)).toBe('medium');
    expect(getSizeClass(large - 1)).toBe('medium');
    expect(getSizeClass(large)).toBe('large');
  });

  it('applies the configured rare-flower chance to large flowers', () => {
    const sampleSize = 10_000;
    let rareCount = 0;
    for (let seed = 0; seed < sampleSize; seed += 1) {
      if (generateFlower(seed, LARGE_MIN_MINUTES).rare) {
        rareCount += 1;
      }
    }

    const expectedRate =
      RARE_FLOWER_CHANCE.numerator / RARE_FLOWER_CHANCE.denominator;
    const actualRate = rareCount / sampleSize;
    expect(Math.abs(actualRate - expectedRate)).toBeLessThan(0.03);
  });

  it('derives FC-6 demo durations from the central custom minimum and presets', () => {
    expect([...FC6_DURATIONS]).toEqual([
      rules.focus.customMinMinutes,
      ...rules.focus.presetsMinutes,
    ]);
    expect([...FC6_DURATIONS]).toEqual([10, 25, 45, 60]);
  });
});
