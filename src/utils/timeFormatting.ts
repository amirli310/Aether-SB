import { StandbyAlarm, WeatherPreset } from '../types/standby';

export interface FormattedClockParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | '';
  dayName: string;
  shortDate: string;
  fullDate: string;
}

export interface AnalogAngles {
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
}

export function formatClockParts(
  date: Date,
  use24Hour: boolean,
  timeZone?: string
): FormattedClockParts {
  const tzOptions: Intl.DateTimeFormatOptions = timeZone ? { timeZone } : {};

  const partsFormatter = new Intl.DateTimeFormat('en-US', {
    ...tzOptions,
    hour12: !use24Hour,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = partsFormatter.formatToParts(date);
  let rawHour = parts.find((p) => p.type === 'hour')?.value ?? '12';
  const minutes = parts.find((p) => p.type === 'minute')?.value ?? '00';
  const seconds = parts.find((p) => p.type === 'second')?.value ?? '00';
  const dayPeriodRaw = parts.find((p) => p.type === 'dayPeriod')?.value?.toUpperCase() ?? '';

  if (use24Hour && rawHour === '24') {
    rawHour = '00';
  }

  const dayName = new Intl.DateTimeFormat('en-US', {
    ...tzOptions,
    weekday: 'long',
  }).format(date);

  const shortDate = new Intl.DateTimeFormat('en-US', {
    ...tzOptions,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);

  const fullDate = new Intl.DateTimeFormat('en-US', {
    ...tzOptions,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(date);

  return {
    hours: rawHour.padStart(2, '0'),
    minutes: minutes.padStart(2, '0'),
    seconds: seconds.padStart(2, '0'),
    period: use24Hour ? '' : dayPeriodRaw === 'PM' ? 'PM' : 'AM',
    dayName,
    shortDate,
    fullDate,
  };
}

export function getAnalogAngles(date: Date, smoothSweep = true): AnalogAngles {
  const ms = smoothSweep ? date.getMilliseconds() : 0;
  const seconds = date.getSeconds() + ms / 1000;
  const minutes = date.getMinutes() + seconds / 60;
  const hours = (date.getHours() % 12) + minutes / 60;

  return {
    hourAngle: hours * 30,
    minuteAngle: minutes * 6,
    secondAngle: seconds * 6,
  };
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function convertTemperature(tempC: number, unit: 'C' | 'F'): number {
  if (unit === 'C') return Math.round(tempC);
  return Math.round((tempC * 9) / 5 + 32);
}

export function getGreetingForHour(hour24: number): string {
  if (hour24 >= 5 && hour24 < 12) return 'Good Morning';
  if (hour24 >= 12 && hour24 < 17) return 'Good Afternoon';
  if (hour24 >= 17 && hour24 < 22) return 'Good Evening';
  return 'Late Night';
}

export function formatAlarmTime(hour24: number, minute: number, use24Hour: boolean): string {
  const safeH = ((Math.floor(hour24) % 24) + 24) % 24;
  const safeM = ((Math.floor(minute) % 60) + 60) % 60;
  if (use24Hour) {
    return `${String(safeH).padStart(2, '0')}:${String(safeM).padStart(2, '0')}`;
  }
  const period = safeH >= 12 ? 'PM' : 'AM';
  const h12 = safeH % 12 === 0 ? 12 : safeH % 12;
  return `${String(h12).padStart(2, '0')}:${String(safeM).padStart(2, '0')} ${period}`;
}

export function getSecondsUntilAlarm(alarm: StandbyAlarm, now: Date): number {
  const target = new Date(now);
  target.setHours(alarm.hour24, alarm.minute, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return Math.max(0, Math.round((target.getTime() - now.getTime()) / 1000));
}

export function mapWmoCodeToCondition(code: number, isDay = true): WeatherPreset['condition'] {
  if (code === 0) return isDay ? 'Clear Sky' : 'Clear Night';
  if (code >= 1 && code <= 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Misty Dawn';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
    return 'Light Rain';
  }
  return 'Crisp Breeze';
}

export function detectHorizontalSwipe(
  deltaX: number,
  deltaY: number,
  thresholdPx = 65
): 'left' | 'right' | null {
  if (Math.abs(deltaX) < thresholdPx) return null;
  if (Math.abs(deltaX) < Math.abs(deltaY) * 1.4) return null;
  return deltaX < 0 ? 'left' : 'right';
}
