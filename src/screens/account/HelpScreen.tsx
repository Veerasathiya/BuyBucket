import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Keyboard, Linking, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, Card, Chip, Divider, FormScrollView, FormTextField, Icon, ListItem, Screen, Section, Text } from '@/components/ui';
import { ENV } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/context/ToastContext';
import { useCreateSupportTicket } from '@/hooks/queries/account';
import { useHeaderHeight } from '@/navigation/useHeaderHeight';
import { getErrorMessage } from '@/services/api/errors';
import { resetMockDatabase } from '@/services/mock/db';
import { logout } from '@/services/session';
import type { IconName, SupportTopic } from '@/types';
import { supportTicketSchema, type SupportTicketFormValues } from '@/utils/validation';

const TOPICS: { value: SupportTopic; label: string }[] = [
  { value: 'order', label: 'An order' },
  { value: 'payment', label: 'Payment' },
  { value: 'return', label: 'Return / refund' },
  { value: 'account', label: 'My account' },
  { value: 'other', label: 'Something else' },
];

const FAQS: { question: string; answer: string }[] = [
  {
    question: 'How do I track my order?',
    answer:
      'Go to Profile › My orders and open the order. The status timeline updates as your parcel moves, and "Track" shows the courier and tracking ID once it ships.',
  },
  {
    question: 'Can I cancel an order?',
    answer:
      'Yes, until it ships. Open the order and tap "Cancel order". Prepaid orders are refunded to the original payment method within 5-7 business days.',
  },
  {
    question: 'How do returns work?',
    answer:
      'Most items can be returned within their return window after delivery. Open the delivered order, tap "Return items", choose the items and a pickup is scheduled within 2 days.',
  },
  {
    question: 'When will I get my refund?',
    answer:
      'Refunds start as soon as a cancellation is confirmed or a return is picked up. Bank and card refunds take 5-7 business days; BuyBucket Wallet refunds are instant.',
  },
  {
    question: 'Which payment methods can I use?',
    answer:
      'UPI (Google Pay, PhonePe, Paytm, BHIM or any UPI ID), credit and debit cards (Visa, Mastercard, RuPay, Amex) and Cash on Delivery on orders up to ₹50,000.',
  },
  {
    question: 'My payment failed but money was debited. What now?',
    answer:
      'Your bank reverses failed payments automatically within 5-7 business days. You can retry the payment for the same order from My orders within 24 hours.',
  },
  {
    question: 'Is it safe to save my card?',
    answer:
      'Yes. Cards are tokenized by our PCI-DSS compliant payment partner. We only store the last four digits, and never your CVV.',
  },
];

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={styles.faqHeader}>
        <Text variant="bodyMedium" style={styles.flex}>
          {question}
        </Text>
        <Icon name={open ? 'remove' : 'add'} size={20} color="primary" />
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)}>
          <Text variant="caption" color="textSecondary" style={styles.faqAnswer}>
            {answer}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
}

function ContactTile({ icon, title, subtitle, onPress }: { icon: IconName; title: string; subtitle: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Card onPress={onPress} accessibilityLabel={`${title}: ${subtitle}`} style={styles.contact}>
      <View style={[styles.contactIcon, { backgroundColor: colors.primarySoft }]}>
        <Icon name={icon} size={20} color="primary" />
      </View>
      <Text variant="bodySemibold">{title}</Text>
      <Text variant="small" color="textSecondary" numberOfLines={1}>
        {subtitle}
      </Text>
    </Card>
  );
}

export default function HelpScreen() {
  const params = useLocalSearchParams<{ orderNumber?: string }>();
  const toast = useToast();
  const headerHeight = useHeaderHeight();
  const createTicket = useCreateSupportTicket();
  const { control, handleSubmit, reset, formState } = useForm<SupportTicketFormValues>({
    resolver: zodResolver(supportTicketSchema),
    defaultValues: { topic: params.orderNumber ? 'order' : 'other', orderNumber: params.orderNumber ?? '', message: '' },
    mode: 'onTouched',
  });

  const openUrl = (url: string) =>
    Linking.openURL(url).catch(() => toast.show({ message: 'No app available to handle this', type: 'error' }));

  const onSubmit = handleSubmit(async (values) => {
    try {
      const ticket = await createTicket.mutateAsync({
        topic: values.topic,
        orderNumber: values.orderNumber || undefined,
        message: values.message,
      });
      reset({ topic: values.topic, orderNumber: '', message: '' });
      Keyboard.dismiss();
      toast.show({
        message: `Request #${ticket.id.slice(-6).toUpperCase()} received. We'll reply within 24 hours.`,
        type: 'success',
        durationMs: 5000,
      });
    } catch (error) {
      toast.show({ message: getErrorMessage(error), type: 'error' });
    }
  });

  const confirmReset = () =>
    Alert.alert('Reset demo data?', 'Orders, addresses and saved methods return to the original demo data and you will be logged out.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: async () => {
          await resetMockDatabase();
          await logout();
        },
      },
    ]);

  return (
    <Screen background="backgroundAlt">
      <FormScrollView headerOffset={headerHeight} contentContainerStyle={styles.content}>
        <View style={styles.contacts}>
          <ContactTile icon="call-outline" title="Call us" subtitle={ENV.supportPhone} onPress={() => openUrl(`tel:${ENV.supportPhone.replace(/[^\d+]/g, '')}`)} />
          <ContactTile icon="mail-outline" title="Email us" subtitle={ENV.supportEmail} onPress={() => openUrl(`mailto:${ENV.supportEmail}`)} />
        </View>
        <Text variant="small" color="textMuted" align="center">
          Support is available 8 AM – 10 PM, every day.
        </Text>

        <Section title="Frequently asked questions">
          {FAQS.map((faq, index) => (
            <View key={faq.question}>
              {index > 0 ? <Divider /> : null}
              <FaqItem question={faq.question} answer={faq.answer} />
            </View>
          ))}
        </Section>

        <Section title="Raise a request" subtitle="Tell us what happened and we'll get back to you">
          <Controller
            control={control}
            name="topic"
            render={({ field }) => (
              <View style={styles.chips}>
                {TOPICS.map((topic) => (
                  <Chip
                    key={topic.value}
                    label={topic.label}
                    selected={field.value === topic.value}
                    onPress={() => field.onChange(topic.value)}
                    size="sm"
                  />
                ))}
              </View>
            )}
          />
          <FormTextField
            control={control}
            name="orderNumber"
            label="Order number (optional)"
            placeholder="e.g. BB26122300012"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={20}
          />
          <FormTextField
            control={control}
            name="message"
            label="How can we help?"
            placeholder="Describe the issue in a few sentences"
            multiline
            maxLength={1000}
            showCount
          />
          <Button title="Submit request" onPress={() => onSubmit()} loading={formState.isSubmitting} fullWidth />
        </Section>

        <Card padding={0}>
          <ListItem icon="shield-checkmark-outline" title="Privacy Policy" onPress={() => router.push('/privacy-policy')} />
          <Divider inset={64} />
          <ListItem icon="document-text-outline" title="Terms of Use" onPress={() => router.push('/terms')} />
          {ENV.useMockApi ? (
            <>
              <Divider inset={64} />
              <ListItem
                icon="refresh-circle-outline"
                title="Reset demo data"
                subtitle="Restore the sample orders and account"
                destructive
                onPress={confirmReset}
              />
            </>
          ) : null}
        </Card>
      </FormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: 16,
    padding: 16,
  },
  contacts: {
    flexDirection: 'row',
    gap: 12,
  },
  contact: {
    flex: 1,
    gap: 4,
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  faqAnswer: {
    paddingBottom: 12,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
});
