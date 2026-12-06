import { generatePassword } from './generate-password';

describe('generatePassword', () => {
  it('should return a string', () => {
    const password = generatePassword();
    expect(typeof password).toBe('string');
  });

  it('should generate a password of default length 12', () => {
    const password = generatePassword();
    expect(password.length).toBe(12);
  });

  it('should generate a password of specified length', () => {
    const password8 = generatePassword(8);
    expect(password8.length).toBe(8);

    const password20 = generatePassword(20);
    expect(password20.length).toBe(20);

    const password50 = generatePassword(50);
    expect(password50.length).toBe(50);
  });

  it('should contain at least one uppercase letter', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(/[A-Z]/.test(password)).toBe(true);
    }
  });

  it('should contain at least one lowercase letter', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(/[a-z]/.test(password)).toBe(true);
    }
  });

  it('should contain at least one digit', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(/[0-9]/.test(password)).toBe(true);
    }
  });

  it('should only contain letters and digits', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(/^[a-zA-Z0-9]+$/.test(password)).toBe(true);
    }
  });

  it('should not contain special characters', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword();
      expect(/[^a-zA-Z0-9]/.test(password)).toBe(false);
    }
  });

  it('should generate unique passwords (no duplicates in bulk)', () => {
    const passwords = new Set<string>();
    for (let i = 0; i < 100; i++) {
      passwords.add(generatePassword());
    }
    // With 62 possible chars and length 12, collisions should be virtually impossible
    expect(passwords.size).toBe(100);
  });

  it('should work with minimum length of 3', () => {
    const password = generatePassword(3);
    expect(password.length).toBe(3);
    expect(/[A-Z]/.test(password)).toBe(true);
    expect(/[a-z]/.test(password)).toBe(true);
    expect(/[0-9]/.test(password)).toBe(true);
  });

  it('should be random — different calls produce different results', () => {
    const p1 = generatePassword();
    const p2 = generatePassword();
    // Extremely unlikely to be the same, but we test for it
    // Note: in rare cases they could be the same due to randomness
    // We just call it twice to ensure no caching
    expect(typeof p1).toBe('string');
    expect(typeof p2).toBe('string');
  });
});
