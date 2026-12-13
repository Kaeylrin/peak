// Keep this in sync with the password policy configured in Supabase Auth.
const symbols = `!@#$%^&*()_+-=[]{};'\\:"|<>?,./\u0060~`

export function passwordChecks(password) {
  return {
    length: Array.from(password).length >= 12,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: Array.from(password).some((character) => symbols.includes(character)),
  }
}

export function validNewPassword(password) {
  return Object.values(passwordChecks(password)).every(Boolean)
}
