/**
 * Генерирует случайный пароль заданной длины.
 * Пароль содержит буквы (верхний + нижний регистр) и цифры.
 */
export function generatePassword(length = 12): string {
  const upperCase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowerCase = 'abcdefghijklmnopqrstuvwxyz';
  const digits = '0123456789';
  const allChars = upperCase + lowerCase + digits;

  // Гарантируем хотя бы один символ каждого типа
  let password = '';
  password += upperCase[Math.floor(Math.random() * upperCase.length)];
  password += lowerCase[Math.floor(Math.random() * lowerCase.length)];
  password += digits[Math.floor(Math.random() * digits.length)];

  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  // Перемешиваем символы
  return password
    .split('')
    .sort(() => Math.random() - 0.5)
    .join('');
}
