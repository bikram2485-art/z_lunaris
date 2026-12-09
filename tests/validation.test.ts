import assert from 'node:assert/strict';
import test from 'node:test';
import { createInputsForSite } from '../src/data/lunarSites';
import { validateSimulationInputs } from '../src/server/validation/validateInputs';

test('Validation edge case 1: NaN and non-finite numbers fall back to site defaults and flag errors', () => {
  const base = createInputsForSite('shackleton_rim');
  const { sanitized, issues, hasErrors } = validateSimulationInputs({
    ...base,
    surfaceTempK: Number.NaN,
    iceConcentrationPct: Number.POSITIVE_INFINITY,
    solarPanelAreaM2: Number.NEGATIVE_INFINITY,
  });

  assert.equal(hasErrors, true);
  assert.equal(sanitized.surfaceTempK, 112);
  assert.equal(sanitized.iceConcentrationPct, 0.8);
  assert.equal(sanitized.solarPanelAreaM2, 65);
  assert.ok(issues.some((i) => i.field === 'surfaceTempK' && i.severity === 'error'));
  assert.ok(issues.some((i) => i.field === 'iceConcentrationPct' && i.severity === 'error'));
  assert.ok(issues.some((i) => i.field === 'solarPanelAreaM2' && i.severity === 'error'));
});

test('Validation edge case 2: negative values clamp to minimum physical bounds and report errors', () => {
  const base = createInputsForSite('shackleton_rim');
  const { sanitized, issues, hasErrors } = validateSimulationInputs({
    ...base,
    excavationDepthM: -2.0,
    solarPanelAreaM2: -15,
    iceConcentrationPct: -5,
    illuminationPct: -10,
  });

  assert.equal(hasErrors, true);
  assert.equal(sanitized.excavationDepthM, 0.05);
  assert.equal(sanitized.solarPanelAreaM2, 1);
  assert.equal(sanitized.iceConcentrationPct, 0);
  assert.equal(sanitized.illuminationPct, 0);
  assert.ok(issues.length >= 4);
});

test('Validation edge case 3: huge out-of-range values clamp to maximum bounds', () => {
  const base = createInputsForSite('shackleton_rim');
  const { sanitized, issues, hasErrors } = validateSimulationInputs({
    ...base,
    surfaceTempK: 50000,
    solarPanelAreaM2: 1e6,
    storedEnergyKwh: 1e8,
    excavationDepthM: 99,
  });

  assert.equal(hasErrors, true);
  assert.equal(sanitized.surfaceTempK, 410);
  assert.equal(sanitized.solarPanelAreaM2, 2000);
  assert.equal(sanitized.storedEnergyKwh, 25000);
  assert.equal(sanitized.excavationDepthM, 4);
  assert.ok(issues.length >= 4);
});

test('Validation edge case 4: missing fields in empty payload fall back to safe defaults with errors', () => {
  const { sanitized, issues, hasErrors } = validateSimulationInputs({});

  assert.equal(hasErrors, true);
  assert.equal(sanitized.siteId, 'shackleton_rim');
  assert.equal(sanitized.oxygenMethod, 'hydrogen_reduction');
  assert.equal(sanitized.energyStrategy, 'proportional');
  assert.equal(sanitized.surfaceTempK, 112);
  assert.ok(issues.length > 5);
});

test('Validation edge case 5: numeric strings coerce cleanly while non-numeric strings fall back with errors', () => {
  const base = createInputsForSite('shackleton_rim');
  const { sanitized, issues, hasErrors } = validateSimulationInputs({
    ...base,
    solarExposureHours: '140' as unknown as number,
    excavationDepthM: '1.25' as unknown as number,
    surfaceTempK: 'not-a-number' as unknown as number,
    auxiliaryPowerKw: 'invalid-kw' as unknown as number,
  });

  assert.equal(hasErrors, true);
  assert.equal(sanitized.solarExposureHours, 140);
  assert.equal(sanitized.excavationDepthM, 1.25);
  assert.equal(sanitized.surfaceTempK, 112);
  assert.equal(sanitized.auxiliaryPowerKw, 8);
  assert.ok(!issues.some((i) => i.field === 'solarExposureHours'));
  assert.ok(!issues.some((i) => i.field === 'excavationDepthM'));
  assert.ok(issues.some((i) => i.field === 'surfaceTempK' && i.severity === 'error'));
  assert.ok(issues.some((i) => i.field === 'auxiliaryPowerKw' && i.severity === 'error'));
});
