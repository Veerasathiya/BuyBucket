import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form';

import { TextField, type TextFieldProps } from './TextField';

export interface FormTextFieldProps<T extends FieldValues> extends Omit<TextFieldProps, 'value' | 'onChangeText' | 'error'> {
  /** Typed loosely on context/transformed values so any form's control fits. */
  control: Control<T, any, any>;
  name: Path<T>;
  /** Normalizes input as it is typed, e.g. digits only. */
  transform?: (text: string) => string;
}

/** TextField bound to react-hook-form; shows the field's validation error. */
export function FormTextField<T extends FieldValues>({ control, name, transform, onBlur, ...props }: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          {...props}
          ref={field.ref}
          value={field.value ?? ''}
          onChangeText={(text) => field.onChange(transform ? transform(text) : text)}
          onBlur={(event) => {
            field.onBlur();
            onBlur?.(event);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
