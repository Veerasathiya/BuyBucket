import { useWatch, type Control, type Path } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { FormTextField } from '@/components/ui/FormTextField';
import { cvvLength, detectCardBrand, digitsOnly, formatCardNumber, formatExpiry } from '@/utils/card';

import { CardBrandMark } from './CardBrandMark';

interface CardFieldValues {
  number: string;
  expiry: string;
  holderName: string;
}

export interface CardFieldsProps<T extends CardFieldValues> {
  control: Control<T>;
  /** Payment forms ask for the CVV; saving a card never does. */
  withCvv?: boolean;
}

/** Card number (with brand detection), expiry, optional CVV and name on card. */
export function CardFields<T extends CardFieldValues>({ control, withCvv = false }: CardFieldsProps<T>) {
  const number = String(useWatch({ control, name: 'number' as Path<T> }) ?? '');
  const brand = detectCardBrand(number);

  return (
    <View style={styles.container}>
      <FormTextField
        control={control}
        name={'number' as Path<T>}
        label="Card number"
        placeholder="1234 5678 9012 3456"
        keyboardType="number-pad"
        transform={formatCardNumber}
        maxLength={brand === 'amex' ? 17 : 19}
        autoComplete="cc-number"
        textContentType="creditCardNumber"
        rightElement={<CardBrandMark brand={brand} />}
      />
      <View style={styles.row}>
        <FormTextField
          control={control}
          name={'expiry' as Path<T>}
          label="Expiry"
          placeholder="MM/YY"
          keyboardType="number-pad"
          transform={formatExpiry}
          maxLength={5}
          autoComplete="cc-exp"
          containerStyle={styles.flex}
        />
        {withCvv ? (
          <FormTextField
            control={control}
            name={'cvv' as Path<T>}
            label="CVV"
            placeholder={'•'.repeat(cvvLength(brand))}
            keyboardType="number-pad"
            transform={digitsOnly}
            maxLength={cvvLength(brand)}
            secureTextEntry
            autoComplete="cc-csc"
            containerStyle={styles.flex}
          />
        ) : null}
      </View>
      <FormTextField
        control={control}
        name={'holderName' as Path<T>}
        label="Name on card"
        placeholder="As printed on the card"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  flex: {
    flex: 1,
  },
});
