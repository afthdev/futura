import { useEffect, useState, type ChangeEvent } from 'react';
import { CURRENCIES } from '../data/presets';
import type { CurrencyCode } from '../types/wedding';
import { formatAmountForInput, parseFormattedAmount } from '../utils/formatters';

interface CurrencyInputProps {
  value: number;
  currency: CurrencyCode;
  onChange: (nextValue: number) => void;
  placeholder?: string;
  id?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
}

/**
 * Formatted currency input with live thousand separators (e.g. Rp 150.000.000)
 * and crisp inline currency prefix badge.
 */
export function CurrencyInput({
  value,
  currency,
  onChange,
  placeholder = '0',
  id,
  ariaLabel,
  autoFocus,
}: CurrencyInputProps) {
  const cfg = CURRENCIES[currency] ?? CURRENCIES.IDR;
  const [display, setDisplay] = useState<string>(() => formatAmountForInput(value, currency));

  // Sync display whenever external value or currency changes (e.g. clicking a preset pill)
  useEffect(() => {
    const parsedDisplay = parseFormattedAmount(display, currency);
    if (parsedDisplay !== value) {
      setDisplay(formatAmountForInput(value, currency));
    } else if (value > 0 && display) {
      // Re-format if currency switched (e.g. IDR dots -> MYR commas)
      const expected = formatAmountForInput(value, currency);
      if (!display.endsWith('.') && display !== expected) {
        setDisplay(expected);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, currency]);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    if (!raw.trim()) {
      setDisplay('');
      onChange(0);
      return;
    }

    if (cfg.decimals === 0) {
      const digits = raw.replace(/\D/g, '');
      if (!digits) {
        setDisplay('');
        onChange(0);
        return;
      }
      const num = Math.min(Number(digits), 999_999_999_999);
      const formatted = new Intl.NumberFormat(cfg.locale, {
        maximumFractionDigits: 0,
      }).format(num);
      setDisplay(formatted);
      onChange(num);
      return;
    }

    // Decimal currency (MYR, USD, SGD, EUR, GBP)
    const stripped = raw.replace(/[^0-9.]/g, '');
    const dotIdx = stripped.indexOf('.');
    const intPart = dotIdx >= 0 ? stripped.slice(0, dotIdx) : stripped;
    const decPart =
      dotIdx >= 0 ? stripped.slice(dotIdx + 1).replace(/\./g, '').slice(0, cfg.decimals) : '';

    const intNum = intPart ? Math.min(Number(intPart), 999_999_999_999) : 0;
    const formattedInt = intPart
      ? new Intl.NumberFormat(cfg.locale, { maximumFractionDigits: 0 }).format(intNum)
      : '0';

    const nextDisplay = dotIdx >= 0 ? `${formattedInt}.${decPart}` : formattedInt;
    const numeric = parseFormattedAmount(nextDisplay, currency);
    setDisplay(nextDisplay);
    onChange(numeric);
  }

  return (
    <div className="currency-input-wrap">
      <span className="currency-prefix" aria-hidden="true">
        {cfg.symbol}
      </span>
      <input
        id={id}
        type="text"
        inputMode={cfg.decimals === 0 ? 'numeric' : 'decimal'}
        autoComplete="off"
        aria-label={ariaLabel}
        className="field-input currency-input-field"
        placeholder={placeholder}
        value={display}
        onChange={handleChange}
        autoFocus={autoFocus}
      />
    </div>
  );
}
