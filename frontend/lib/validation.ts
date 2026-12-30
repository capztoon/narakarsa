export const passwordRequirements = [
  "Minimal 8 karakter",
  "Mengandung huruf besar",
  "Mengandung huruf kecil",
  "Mengandung angka",
  "Mengandung karakter khusus",
] as const;

export function getPasswordRequirementStatus(password: string) {
  return [
    { label: passwordRequirements[0], valid: password.length >= 8 },
    { label: passwordRequirements[1], valid: /[A-Z]/.test(password) },
    { label: passwordRequirements[2], valid: /[a-z]/.test(password) },
    { label: passwordRequirements[3], valid: /\d/.test(password) },
    { label: passwordRequirements[4], valid: /[^A-Za-z0-9\s]/.test(password) },
  ];
}

export function validatePassword(password: string) {
  return getPasswordRequirementStatus(password)
    .filter(({ valid }) => !valid)
    .map(({ label }) => label);
}

export function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
