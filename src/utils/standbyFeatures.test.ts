import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectHorizontalSwipe,
  formatAlarmTime,
  getSecondsUntilAlarm,
  mapWmoCodeToCondition,
} from './timeFormatting';
import {
  BUILTIN_PROFILES,
  LIVE_WALLPAPERS,
  STANDBY_STYLES,
} from './standbyPresets';

test('formatAlarmTime formats 12h and 24h alarms accurately', () => {
  assert.equal(formatAlarmTime(7, 5, false), '07:05 AM');
  assert.equal(formatAlarmTime(19, 30, false), '07:30 PM');
  assert.equal(formatAlarmTime(0, 0, false), '12:00 AM');
  assert.equal(formatAlarmTime(19, 30, true), '19:30');
});

test('getSecondsUntilAlarm wraps cleanly to next day when time has passed', () => {
  const now = new Date(2026, 11, 17, 10, 0, 0, 0);
  const laterToday = getSecondsUntilAlarm(
    { id: '1', hour24: 10, minute: 30, label: 'Test', enabled: true, gradualWake: false },
    now
  );
  assert.equal(laterToday, 1800);

  const tomorrow = getSecondsUntilAlarm(
    { id: '2', hour24: 9, minute: 0, label: 'Morning', enabled: true, gradualWake: true },
    now
  );
  assert.equal(tomorrow, 23 * 3600);
});

test('mapWmoCodeToCondition maps Open-Meteo WMO codes properly', () => {
  assert.equal(mapWmoCodeToCondition(0, true), 'Clear Sky');
  assert.equal(mapWmoCodeToCondition(0, false), 'Clear Night');
  assert.equal(mapWmoCodeToCondition(63, true), 'Light Rain');
  assert.equal(mapWmoCodeToCondition(45, true), 'Misty Dawn');
});

test('detectHorizontalSwipe distinguishes horizontal swipes from vertical scrolling', () => {
  assert.equal(detectHorizontalSwipe(-90, 10), 'left');
  assert.equal(detectHorizontalSwipe(95, -15), 'right');
  assert.equal(detectHorizontalSwipe(30, 0), null);
  assert.equal(detectHorizontalSwipe(80, 90), null);
});

test('extended styles, wallpapers, and profiles have unique IDs', () => {
  const styleIds = new Set(STANDBY_STYLES.map((s) => s.id));
  assert.equal(styleIds.size, STANDBY_STYLES.length);
  assert.ok(styleIds.has('nixie-vfd'));
  assert.ok(styleIds.has('photo-frame'));

  const wpIds = new Set(LIVE_WALLPAPERS.map((w) => w.id));
  assert.equal(wpIds.size, LIVE_WALLPAPERS.length);
  assert.ok(wpIds.has('synth-grid'));
  assert.ok(wpIds.has('particle-field'));
  assert.ok(wpIds.has('custom-video'));

  assert.ok(BUILTIN_PROFILES.length >= 4);
});
