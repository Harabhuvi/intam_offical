import { generateSlug, ensureUniqueSlug } from '../utils/slug.util';

describe('generateSlug', () => {
  it('should convert spaces to hyphens', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
  });

  it('should remove special characters', () => {
    expect(generateSlug('Hello, World!')).toBe('hello-world');
  });

  it('should handle multiple spaces', () => {
    expect(generateSlug('  Hello   World  ')).toBe('hello-world');
  });

  it('should lowercase the result', () => {
    expect(generateSlug('ENTERPRISE SOFTWARE')).toBe('enterprise-software');
  });

  it('should handle empty string', () => {
    expect(generateSlug('')).toBe('');
  });
});

describe('ensureUniqueSlug', () => {
  it('should return base slug when suffix is 0', () => {
    expect(ensureUniqueSlug('hello-world', 0)).toBe('hello-world');
  });

  it('should append suffix when non-zero', () => {
    expect(ensureUniqueSlug('hello-world', 2)).toBe('hello-world-2');
  });
});
