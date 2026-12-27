import { CareReminder } from '@/data/canonical-dataset';

export type LogDoseResult =
  | {
      status: 'logged';
      reminder: CareReminder;
      undoExpiresAt: number;
    }
  | {
      status: 'double_dose_warning';
      previousCaregiver: string;
      previousTime: string;
      reminder: CareReminder;
    };

export function attemptLogDose(
  reminder: CareReminder,
  caregiverName: string,
  timeLabel: string,
  nowMs = Date.now(),
): LogDoseResult {
  if (reminder.status === 'Given' && reminder.loggedBy && reminder.loggedAt) {
    return {
      status: 'double_dose_warning',
      previousCaregiver: reminder.loggedBy,
      previousTime: reminder.loggedAt,
      reminder,
    };
  }
  return {
    status: 'logged',
    reminder: {
      ...reminder,
      status: 'Given',
      loggedBy: caregiverName,
      loggedAt: timeLabel,
    },
    undoExpiresAt: nowMs + 10_000,
  };
}

export function confirmSecondDose(
  reminder: CareReminder,
  caregiverName: string,
  timeLabel: string,
): CareReminder {
  return {
    ...reminder,
    status: 'Given',
    loggedBy: `${caregiverName} (2nd dose confirmed)`,
    loggedAt: timeLabel,
  };
}

export function undoLogDose(reminder: CareReminder): CareReminder {
  return {
    ...reminder,
    status: 'Pending',
    loggedBy: undefined,
    loggedAt: undefined,
  };
}

export function snoozeReminderTime(reminder: CareReminder, minutes: 15 | 60): CareReminder {
  return {
    ...reminder,
    status: 'Pending',
    time: `${reminder.time ?? 'Now'} (+${minutes}m)`,
  };
}

export function formatTimezoneReliabilityBadge(timezone = 'Africa/Cairo'): string {
  return `${timezone} · Local Alarm`;
}

export function isWithinRapidTapWindow(
  lastAttemptMs: number | null,
  nowMs = Date.now(),
  windowMs = 5000,
): boolean {
  if (lastAttemptMs === null) return false;
  return nowMs - lastAttemptMs >= 0 && nowMs - lastAttemptMs < windowMs;
}
