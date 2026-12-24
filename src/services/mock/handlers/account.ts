import { z } from 'zod';

import { ENDPOINTS } from '@/services/api/endpoints';
import type { AppNotification, Gender, NotificationPreferences, SupportTicket, User } from '@/types';
import { emailField, nameField, phoneField, supportTicketSchema } from '@/utils/validation';

import { addNotification, getDb, requireUser, toPublicUser, userData } from '../db';
import { badRequest, notFound, route } from '../router';
import { conflict, iso, unprocessable, validateBody } from './helpers';

const GENDERS: Gender[] = ['male', 'female', 'other'];
const profileBodySchema = z.object({ name: nameField, email: emailField, phone: phoneField });

route(
  'PATCH',
  ENDPOINTS.users.me,
  ({ body, userId }): User => {
    const input = validateBody(profileBodySchema, body);
    const email = input.email.toLowerCase();
    const phone = input.phone.replace(/\D/g, '').slice(-10);
    const db = getDb();
    if (db.users.some((user) => user.id !== userId && user.email.toLowerCase() === email)) {
      conflict('EMAIL_TAKEN', 'This email is already used by another account.', { email: 'Already in use' });
    }
    if (db.users.some((user) => user.id !== userId && user.phone === phone)) {
      conflict('PHONE_TAKEN', 'This mobile number is already used by another account.', { phone: 'Already in use' });
    }

    const gender = body?.gender === undefined || body.gender === null ? undefined : body.gender;
    if (gender !== undefined && !GENDERS.includes(gender)) badRequest('Invalid gender', { gender: 'Invalid value' });
    const dateOfBirth = typeof body?.dateOfBirth === 'string' && body.dateOfBirth ? body.dateOfBirth : undefined;
    if (dateOfBirth !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      badRequest('Invalid date of birth', { dateOfBirth: 'Use YYYY-MM-DD' });
    }

    const user = requireUser(userId);
    Object.assign(user, { name: input.name, email, phone, gender, dateOfBirth });
    return toPublicUser(user);
  },
  { auth: true }
);

/* ---------------------------------------------------------------------------------------------
 * Notifications
 * -------------------------------------------------------------------------------------------*/

route(
  'GET',
  ENDPOINTS.notifications.list,
  ({ userId }) => [...userData(userId).notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  { auth: true }
);

route(
  'POST',
  ENDPOINTS.notifications.readAll,
  ({ userId }) => {
    userData(userId).notifications.forEach((notification) => {
      notification.read = true;
    });
    return { success: true };
  },
  { auth: true }
);

route(
  'POST',
  '/notifications/:id/read',
  ({ params, userId }): AppNotification => {
    const notification =
      userData(userId).notifications.find((candidate) => candidate.id === params.id) ?? notFound('Notification');
    notification.read = true;
    return notification;
  },
  { auth: true }
);

route('GET', ENDPOINTS.notifications.preferences, ({ userId }) => userData(userId).notificationPreferences, {
  auth: true,
});

const PREFERENCE_KEYS: (keyof NotificationPreferences)[] = ['push', 'email', 'sms', 'orderUpdates', 'offers', 'priceDrops'];

route(
  'PUT',
  ENDPOINTS.notifications.preferences,
  ({ body, userId }): NotificationPreferences => {
    const data = userData(userId);
    const next = { ...data.notificationPreferences };
    for (const key of PREFERENCE_KEYS) {
      if (body?.[key] === undefined) continue;
      if (typeof body[key] !== 'boolean') badRequest(`${key} must be true or false`);
      next[key] = body[key];
    }
    data.notificationPreferences = next;
    return next;
  },
  { auth: true }
);

/* ---------------------------------------------------------------------------------------------
 * Support
 * -------------------------------------------------------------------------------------------*/

route(
  'POST',
  ENDPOINTS.support.tickets,
  ({ body, userId, now }): SupportTicket => {
    const input = validateBody(supportTicketSchema, { ...body, orderNumber: body?.orderNumber ?? '' });
    const data = userData(userId);
    const orderNumber = input.orderNumber.toUpperCase().replace(/^#/, '') || undefined;
    if (orderNumber && !data.orders.some((order) => order.orderNumber === orderNumber)) {
      unprocessable('ORDER_NOT_FOUND', 'We could not find an order with this number.', { orderNumber: 'Order not found' });
    }
    const ticket: SupportTicket = {
      id: `TKT${Math.floor(100_000 + Math.random() * 900_000)}`,
      topic: input.topic,
      orderNumber,
      message: input.message,
      status: 'open',
      createdAt: iso(now),
    };
    data.tickets.unshift(ticket);
    addNotification(
      userId,
      {
        type: 'account',
        title: `Request ${ticket.id} received`,
        body: 'Our support team will get back to you within 24 hours.',
      },
      now
    );
    return ticket;
  },
  { auth: true }
);
