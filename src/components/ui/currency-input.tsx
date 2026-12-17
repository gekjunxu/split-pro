import React from 'react';

import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { cn } from '~/lib/utils';
import { isExpression } from '~/utils/expression';

import { Input, type InputProps } from './input';

const CurrencyInput: React.FC<
  Omit<InputProps, 'type' | 'inputMode'> & {
    currency: string;
    strValue: string;
    onValueChange: (v: { strValue?: string; bigIntValue?: bigint }) => void;
    allowExpressions?: boolean;
    allowNegative?: boolean;
    hideSymbol?: boolean;
  }
> = ({
  className,
  currency,
  allowExpressions = false,
  allowNegative,
  strValue,
  onValueChange,
  hideSymbol,
  ...props
}) => {
  const { getCurrencyHelpersCached } = useTranslationWithUtils(undefined);
  const {
    format,
    parseToCleanString,
    toSafeBigInt,
    evaluateExpressionInput,
    hasDuplicateDecimalSeparator,
    removeValidGroupingSeparators,
    sanitizeInput,
  } = getCurrencyHelpersCached(currency);
  const hasDuplicateDecimal = hasDuplicateDecimalSeparator(strValue);

  const onToggleSign = React.useCallback(() => {
    const cleanString = parseToCleanString(strValue, true);
    const nextStrValue = cleanString.startsWith('-')
      ? cleanString.slice(1)
      : '' === cleanString
        ? '-'
        : `-${cleanString}`;
    const bigIntValue = toSafeBigInt(nextStrValue, true);

    onValueChange({ strValue: nextStrValue, bigIntValue });
  }, [onValueChange, parseToCleanString, strValue, toSafeBigInt]);

  return (
    <Input
      className={cn('text-lg placeholder:text-sm', className)}
      inputMode={allowExpressions ? 'text' : 'decimal'}
      value={strValue}
      onFocus={() => {
        if (!allowExpressions || (!isExpression(strValue) && !hasDuplicateDecimal)) {
          onValueChange({ strValue: parseToCleanString(strValue, allowNegative) });
        }
      }}
      onBlur={() => {
        if (allowExpressions && (isExpression(strValue) || hasDuplicateDecimal)) {
          return;
        }

        const formattedValue = format(strValue, { signed: allowNegative, hideSymbol });
        return onValueChange({ strValue: formattedValue });
      }}
      onChange={(e) => {
        const rawValue = e.target.value;
        const normalizedValue = allowExpressions
          ? removeValidGroupingSeparators(rawValue)
          : rawValue;
        if (allowExpressions && hasDuplicateDecimalSeparator(normalizedValue)) {
          return onValueChange({ strValue: normalizedValue, bigIntValue: 0n });
        }
        if (allowExpressions && isExpression(normalizedValue)) {
          return onValueChange(evaluateExpressionInput(normalizedValue));
        }

        const strValue = sanitizeInput(normalizedValue, allowNegative, true);
        const bigIntValue = toSafeBigInt(strValue, allowNegative);
        onValueChange({ strValue, bigIntValue });
      }}
      leftIcon={
        allowNegative ? (
          <button
            type="button"
            aria-label="Toggle negative amount"
            className="text-muted-foreground hover:text-foreground flex size-5 items-center justify-center text-lg leading-none"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleSign}
          >
            {parseToCleanString(strValue, true).startsWith('-') ? '+' : '-'}
          </button>
        ) : undefined
      }
      {...props}
    />
  );
};

CurrencyInput.displayName = 'CurrencyInput';

export { CurrencyInput };
