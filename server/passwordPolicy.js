export const MIN_SIGNUP_PASSWORD_LENGTH = 12;
export const PASSWORD_TOO_LONG = 'Your password is too long. Try a shorter password or use fewer emoji and accented characters.';

export function exceedsPasswordLimit(password) {
  return new TextEncoder().encode(password).length > 72;
}
