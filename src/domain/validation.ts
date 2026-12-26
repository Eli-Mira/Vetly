export type PasswordStrength = 'weak' | 'fair' | 'strong';

export function validateEgyptPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    return 'Enter a valid Egyptian mobile number (e.g. 100 555 0192).';
  }
  return null;
}

export function validateEmail(email: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function getPasswordStrength(password: string): PasswordStrength {
  if (password.length < 6) return 'weak';
  const hasUpper = /[A-Z]/.test(password);
  const hasNum = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  if (password.length >= 8 && hasUpper && hasNum && hasSpecial) return 'strong';
  if (password.length >= 8 && (hasUpper || hasNum)) return 'fair';
  return 'weak';
}

export function verifyOtpCode(code: string): { ok: true } | { ok: false; error: string } {
  const clean = code.replace(/\D/g, '');
  if (clean.length !== 6) {
    return { ok: false, error: 'Please enter all 6 digits of your verification code.' };
  }
  // Demo OTP: 123456 (or any 6-digit code other than 000000 so error state is explicitly testable)
  if (clean === '000000') {
    return { ok: false, error: 'Incorrect verification code. Please check the SMS and try again.' };
  }
  return { ok: true };
}

export function validatePetForm(input: {
  name: string;
  breed: string;
  weightKg: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = 'Pet name is required.';
  if (!input.breed.trim()) errors.breed = 'Breed is required.';
  const w = Number(input.weightKg);
  if (!input.weightKg.trim() || Number.isNaN(w) || w <= 0 || w > 120) {
    errors.weightKg = 'Enter a valid weight in kg (0.1 – 120).';
  }
  return errors;
}
