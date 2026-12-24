import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, Text } from '@/components/ui';
import { APP_NAME, ENV } from '@/constants/config';
import { useTheme } from '@/context/ThemeContext';

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

/** Long-form policy page: title, last-updated date and numbered sections. */
export function LegalDocument({ title, updated, intro, sections }: { title: string; updated: string; intro: string; sections: LegalSection[] }) {
  const { spacing, colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }}>
        <View style={styles.header}>
          <Text variant="h1" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="small" color="textMuted">
            Last updated {updated}
          </Text>
        </View>
        <Text variant="body" color="textSecondary">
          {intro}
        </Text>
        {sections.map((section, index) => (
          <View key={section.heading} style={styles.section}>
            <Text variant="h3" accessibilityRole="header">
              {index + 1}. {section.heading}
            </Text>
            {section.paragraphs.map((paragraph) => (
              <Text key={paragraph.slice(0, 40)} variant="body" color="textSecondary" style={styles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>
        ))}
        <View style={[styles.contact, { backgroundColor: colors.surfaceMuted, borderRadius: radius.md }]}>
          <Text variant="bodySemibold">Questions?</Text>
          <Text variant="caption" color="textSecondary">
            Write to {ENV.supportEmail} or call {ENV.supportPhone}. {APP_NAME} responds to privacy requests within 30 days.
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  section: {
    gap: 8,
  },
  paragraph: {
    lineHeight: 23,
  },
  contact: {
    padding: 14,
    gap: 4,
  },
});
