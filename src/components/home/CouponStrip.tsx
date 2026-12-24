import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/context/ThemeContext';
import { useCoupons } from '@/hooks/queries/catalog';
import type { Coupon, IconName } from '@/types';
import { formatPrice } from '@/utils/format';

const ICONS: Record<Coupon['type'], IconName> = {
  percent: 'pricetags',
  flat: 'cash',
  free_delivery: 'car',
};

/** "Offers for you": coupon tickets that open the coupon picker. */
export function CouponStrip() {
  const { colors, radius, isDark } = useTheme();
  const { data: coupons } = useCoupons();
  if (!coupons?.length) return null;

  const tones = [colors.primary, colors.accent, colors.success, colors.info];
  return (
    <View style={styles.section}>
      <SectionHeader
        title="Offers for you"
        subtitle="Apply at checkout"
        actionLabel="View all"
        onAction={() => router.push('/coupons')}
        style={styles.header}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content}>
        {coupons.map((coupon, index) => {
          const tone = tones[index % tones.length];
          return (
            <Pressable
              key={coupon.code}
              onPress={() => router.push('/coupons')}
              accessibilityRole="button"
              accessibilityLabel={`${coupon.title}. Code ${coupon.code}. ${coupon.description}`}
              style={({ pressed }) => [
                styles.ticket,
                {
                  borderRadius: radius.lg,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <View style={[styles.stub, { backgroundColor: `${tone}${isDark ? '33' : '14'}` }]}>
                <Icon name={ICONS[coupon.type]} size={22} color={tone} />
              </View>
              <View style={styles.body}>
                <Text variant="bodySemibold" numberOfLines={1}>
                  {coupon.title}
                </Text>
                <Text variant="small" color="textSecondary" numberOfLines={1}>
                  Min. order {formatPrice(coupon.minOrderValue)}
                </Text>
                <View style={[styles.code, { borderColor: tone, borderRadius: radius.xs }]}>
                  <Text variant="small" style={[styles.codeText, { color: tone }]}>
                    {coupon.code}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  header: {
    paddingHorizontal: 16,
  },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  ticket: {
    width: 236,
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  stub: {
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    padding: 12,
    gap: 4,
  },
  code: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  codeText: {
    fontWeight: '800',
    letterSpacing: 1,
  },
});
