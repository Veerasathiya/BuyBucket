import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text, type ColorToken } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { COMMERCE } from '@/constants/commerce';
import { useTheme } from '@/context/ThemeContext';
import { useAddresses } from '@/hooks/queries/account';
import { useDeliveryEstimate } from '@/hooks/queries/catalog';
import { useCoarseNow } from '@/hooks/useNow';
import type { IconName, Product } from '@/types';
import { getErrorMessage } from '@/services/api/errors';
import { addDeliveryDays } from '@/utils/delivery';
import { formatDate, formatPrice } from '@/utils/format';
import { PATTERNS } from '@/utils/validation';

function InfoRow({ icon, color = 'textSecondary', children }: { icon: IconName; color?: ColorToken; children: string }) {
  return (
    <View style={styles.infoRow}>
      <Icon name={icon} size={18} color={color} />
      <Text variant="caption" color={color === 'textSecondary' ? 'text' : color} style={styles.infoText}>
        {children}
      </Text>
    </View>
  );
}

/** Pincode serviceability check with delivery date, COD and return information. */
export function DeliveryCheck({ product }: { product: Pick<Product, 'codAvailable' | 'returnDays' | 'price'> }) {
  const { colors, radius } = useTheme();
  const now = useCoarseNow();
  const { data: addresses } = useAddresses();
  const defaultPincode = addresses?.find((address) => address.isDefault)?.pincode ?? addresses?.[0]?.pincode;

  const [input, setInput] = useState<string | null>(null);
  const [checked, setChecked] = useState<string | null>(null);
  const value = input ?? defaultPincode ?? '';
  const pincode = checked ?? defaultPincode;
  const valid = PATTERNS.pincode.test(value);
  const estimate = useDeliveryEstimate(pincode);

  const check = () => {
    if (valid) setChecked(value);
  };

  const result = estimate.data;
  return (
    <View style={[styles.container, { borderColor: colors.border, borderRadius: radius.lg }]}>
      <View style={styles.inputRow}>
        <TextField
          value={value}
          onChangeText={(text) => setInput(text.replace(/\D/g, '').slice(0, 6))}
          placeholder="Enter delivery pincode"
          keyboardType="number-pad"
          leftIcon="location-outline"
          maxLength={6}
          returnKeyType="done"
          onSubmitEditing={check}
          containerStyle={styles.input}
          accessibilityLabel="Delivery pincode"
        />
        <Button title="Check" variant="outline" onPress={check} disabled={!valid} style={styles.checkButton} />
      </View>

      {estimate.isFetching && !result ? (
        <View style={styles.infoRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text variant="caption" color="textSecondary">
            Checking delivery options…
          </Text>
        </View>
      ) : estimate.isError ? (
        <InfoRow icon="alert-circle-outline" color="danger">
          {getErrorMessage(estimate.error)}
        </InfoRow>
      ) : result && pincode ? (
        result.serviceable ? (
          <View style={styles.results}>
            <InfoRow icon="cube-outline" color="success">
              {`Delivery by ${formatDate(addDeliveryDays(new Date(now), result.estimatedDays), 'short')}${
                result.city ? ` to ${result.city}` : ''
              }`}
            </InfoRow>
            <InfoRow icon="pricetag-outline">
              {product.price >= COMMERCE.freeDeliveryThreshold
                ? 'Free standard delivery'
                : `Free delivery on orders above ${formatPrice(COMMERCE.freeDeliveryThreshold)}`}
            </InfoRow>
            <InfoRow icon="cash-outline">
              {product.codAvailable && result.codAvailable ? 'Cash on delivery available' : 'Cash on delivery not available'}
            </InfoRow>
            <InfoRow icon="refresh-outline">
              {product.returnDays > 0 ? `${product.returnDays}-day easy returns` : 'This item is not returnable'}
            </InfoRow>
          </View>
        ) : (
          <InfoRow icon="close-circle-outline" color="danger">
            {`Sorry, we don't deliver to ${result.pincode} yet`}
          </InfoRow>
        )
      ) : (
        <Text variant="caption" color="textSecondary">
          Enter a pincode to see delivery dates and options.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  input: {
    flex: 1,
  },
  checkButton: {
    minWidth: 84,
  },
  results: {
    gap: 10,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoText: {
    flex: 1,
  },
});
