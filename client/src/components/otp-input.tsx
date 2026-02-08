import { useRef, useEffect, useCallback } from "react";

interface OtpInputProps {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function OtpInput({
  length = 4,
  value,
  onChange,
  onComplete,
  disabled = false,
  autoFocus = true,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = value.split("").concat(Array(length).fill("")).slice(0, length);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleComplete = useCallback(
    (newValue: string) => {
      if (newValue.length === length && onComplete) {
        onComplete(newValue);
      }
    },
    [length, onComplete]
  );

  const focusInput = (index: number) => {
    if (index >= 0 && index < length) {
      inputRefs.current[index]?.focus();
    }
  };

  const handleChange = (index: number, char: string) => {
    if (disabled) return;
    const digit = char.replace(/\D/g, "").slice(-1);
    if (!digit && char !== "") return;

    const arr = value.split("").concat(Array(length).fill("")).slice(0, length);
    arr[index] = digit;
    const newValue = arr.join("").replace(/\s/g, "");
    onChange(newValue);

    if (digit && index < length - 1) {
      focusInput(index + 1);
    }

    if (newValue.length === length) {
      handleComplete(newValue);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = value.split("").concat(Array(length).fill("")).slice(0, length);
      if (arr[index]) {
        arr[index] = "";
        onChange(arr.join("").trimEnd());
      } else if (index > 0) {
        arr[index - 1] = "";
        onChange(arr.join("").trimEnd());
        focusInput(index - 1);
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusInput(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusInput(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (pasted) {
      onChange(pasted);
      focusInput(Math.min(pasted.length, length - 1));
      if (pasted.length === length) {
        handleComplete(pasted);
      }
    }
  };

  return (
    <div className="flex items-center justify-center gap-3" role="group" aria-label="Verification code - 4 digits" data-testid="otp-input-group">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => { inputRefs.current[index] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className="flex-1 max-w-14 aspect-square text-center text-2xl font-bold border-2 rounded-md bg-background text-foreground border-border focus:border-primary focus:ring-0 focus:outline-none transition-colors disabled:opacity-50"
          data-testid={`input-otp-digit-${index}`}
          aria-label={`Digit ${index + 1}`}
        />
      ))}
    </div>
  );
}
