import type { AppNotification } from '@/types';

/** Seed notifications for the notification center (UI-only in this sprint). */
export const mockNotifications: readonly AppNotification[] = [
  {
    id: 'ntf_001',
    level: 'critical',
    title: 'Security alert',
    message: 'A phishing campaign is targeting employees. Review the alert.',
    createdAt: '2026-07-01T08:15:00Z',
    read: false,
  },
  {
    id: 'ntf_002',
    level: 'warning',
    title: 'Scheduled maintenance',
    message: 'VPN maintenance this weekend may affect remote access.',
    createdAt: '2026-06-30T14:00:00Z',
    read: false,
  },
  {
    id: 'ntf_003',
    level: 'info',
    title: 'New knowledge article',
    message: 'A guide on requesting software access was just published.',
    createdAt: '2026-06-28T10:30:00Z',
    read: true,
  },
];
