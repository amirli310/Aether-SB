import test from 'node:test';
import assert from 'node:assert/strict';
import {
  convertTemperature,
  formatClockParts,
  formatDurationSeconds,
  getAnalogAngles,
  getGreetingForHour,
} from './timeFormatting';
import { ACCENT_THEMES, BUILTIN_TRACKS, LIVE_WALLPAPERS, STANDBY_STYLES } from './standbyPresets';

test('formatClockParts formats 24h and 12h modes accurately', () => {
  const sample = new Date('2026-12-17T15:07:09Z');
  const utc24 = formatClockParts(sample, true, 'UTC');
  assert.equal(utc24.hours, '15');
  assert.equal(utc24.minutes, '07');
  assert.equal(utc24.seconds, '09');
  assert.equal(utc24.period, '');

  const utc12 = formatClockParts(sample, false, 'UTC');
  assert.equal(utc12.hours, '03');
  assert.equal(utc12.minutes, '07');
  assert.equal(utc12.period, 'PM');
});

test('getAnalogAngles calculates exact hand degrees at 3:30:15', () => {
  const d = new Date(2026, 11, 17, 3, 30, 15, 0);
  const angles = getAnalogAngles(d, false);
  assert.equal(angles.secondAngle, 90);
  assert.equal(angles.minuteAngle, 181.5);
  assert.equal(Math.round(angles.hourAngle * 100) / 100, 105.13);
});

test('formatDurationSeconds handles minutes and hours cleanly', () => {
  assert.equal(formatDurationSeconds(0), '00:00');
  assert.equal(formatDurationSeconds(65), '01:05');
  assert.equal(formatDurationSeconds(3661), '1:01:01');
  assert.equal(formatDurationSeconds(-12), '00:00');
});

test('convertTemperature converts Celsius to Fahrenheit accurately', () => {
  assert.equal(convertTemperature(0, 'C'), 0);
  assert.equal(convertTemperature(0, 'F'), 32);
  assert.equal(convertTemperature(20, 'F'), 68);
});

test('getGreetingForHour returns appropriate time-of-day greetings', () => {
  assert.equal(getGreetingForHour(8), 'Good Morning');
  assert.equal(getGreetingForHour(14), 'Good Afternoon');
  assert.equal(getGreetingForHour(19), 'Good Evening');
  assert.equal(getGreetingForHour(2), 'Late Night');
});

test('standby presets have unique IDs and valid cover/image metadata', () => {
  const styleIds = new Set(STANDBY_STYLES.map((s) => s.id));
  assert.equal(styleIds.size, STANDBY_STYLES.length);
  assert.ok(STANDBY_STYLES.length >= 6);

  const wallpaperIds = new Set(LIVE_WALLPAPERS.map((w) => w.id));
  assert.equal(wallpaperIds.size, LIVE_WALLPAPERS.length);
  assert.ok(LIVE_WALLPAPERS.length >= 9);

  const accentIds = new Set(ACCENT_THEMES.map((a) => a.id));
  assert.equal(accentIds.size, ACCENT_THEMES.length);

  assert.ok(BUILTIN_TRACKS.length >= 4);
  for (const track of BUILTIN_TRACKS) {
    assert.ok(track.coverUrl.startsWith('/src/assets/images/'));
    assert.ok(track.durationSec > 0);
  }
});
