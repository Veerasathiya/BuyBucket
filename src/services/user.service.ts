import type { SupportTicket, SupportTicketInput, UpdateProfileInput, User } from '@/types';

import { http } from './api/client';
import { ENDPOINTS } from './api/endpoints';

export const userService = {
  updateProfile: (input: UpdateProfileInput) => http.patch<User>(ENDPOINTS.users.me, input),
  createSupportTicket: (input: SupportTicketInput) => http.post<SupportTicket>(ENDPOINTS.support.tickets, input),
};
