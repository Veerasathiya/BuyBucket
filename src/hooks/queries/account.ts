import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { addressService } from '@/services/address.service';
import { notificationService } from '@/services/notification.service';
import { paymentService } from '@/services/payment';
import { queryKeys } from '@/services/query/keys';
import { userService } from '@/services/user.service';
import { useAuthStore } from '@/store/authStore';
import type {
  AddCardInput,
  Address,
  AddressInput,
  AppNotification,
  NotificationPreferences,
  SupportTicketInput,
  UpdateProfileInput,
} from '@/types';

/* ------------------------------ Addresses ------------------------------ */

export function useAddresses() {
  return useQuery({ queryKey: queryKeys.addresses(), queryFn: addressService.getAddresses });
}

export function useSaveAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: AddressInput }) =>
      id ? addressService.updateAddress(id, input) : addressService.createAddress(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses() }),
  });
}

export function useDeleteAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressService.deleteAddress(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.addresses() }),
  });
}

export function useMakeDefaultAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressService.makeDefault(id),
    onSuccess: (addresses: Address[]) => queryClient.setQueryData(queryKeys.addresses(), addresses),
  });
}

/* --------------------------- Payment methods --------------------------- */

export function usePaymentMethods() {
  return useQuery({ queryKey: queryKeys.paymentMethods(), queryFn: paymentService.getSavedMethods });
}

function useInvalidatePaymentMethods() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: queryKeys.paymentMethods() });
}

export function useAddCard() {
  const onSuccess = useInvalidatePaymentMethods();
  return useMutation({ mutationFn: (input: AddCardInput) => paymentService.addCard(input), onSuccess });
}

export function useAddUpi() {
  const onSuccess = useInvalidatePaymentMethods();
  return useMutation({ mutationFn: (vpa: string) => paymentService.addUpi(vpa), onSuccess });
}

export function useRemovePaymentMethod() {
  const onSuccess = useInvalidatePaymentMethods();
  return useMutation({ mutationFn: (id: string) => paymentService.removeMethod(id), onSuccess });
}

export function useMakeDefaultPaymentMethod() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => paymentService.makeDefault(id),
    onSuccess: (methods) => queryClient.setQueryData(queryKeys.paymentMethods(), methods),
  });
}

export function useValidateUpi() {
  return useMutation({ mutationFn: (vpa: string) => paymentService.validateUpi(vpa) });
}

/* ---------------------------- Notifications ---------------------------- */

export function useNotifications() {
  return useQuery({ queryKey: queryKeys.notifications(), queryFn: notificationService.getNotifications });
}

export function useUnreadNotificationCount(): number {
  const { data } = useNotifications();
  return data ? data.filter((notification) => !notification.read).length : 0;
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onMutate: (id) => {
      queryClient.setQueryData<AppNotification[]>(queryKeys.notifications(), (current) =>
        current?.map((notification) => (notification.id === id ? { ...notification, read: true } : notification))
      );
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationService.markAllRead,
    onMutate: () => {
      queryClient.setQueryData<AppNotification[]>(queryKeys.notifications(), (current) =>
        current?.map((notification) => ({ ...notification, read: true }))
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
}

export function useNotificationPreferences() {
  return useQuery({ queryKey: queryKeys.notificationPreferences(), queryFn: notificationService.getPreferences });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  const key = queryKeys.notificationPreferences();
  return useMutation({
    mutationFn: (preferences: NotificationPreferences) => notificationService.updatePreferences(preferences),
    onMutate: async (preferences) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPreferences>(key);
      queryClient.setQueryData(key, preferences);
      return { previous };
    },
    onError: (_error, _preferences, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (preferences) => queryClient.setQueryData(key, preferences),
  });
}

/* ------------------------------- Profile ------------------------------- */

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => userService.updateProfile(input),
    onSuccess: (user) => useAuthStore.getState().updateUser(user),
  });
}

export function useCreateSupportTicket() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SupportTicketInput) => userService.createSupportTicket(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications() }),
  });
}
