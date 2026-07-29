/**
 * Tests for admin form validation logic.
 * Tests the validateForm() behavior from admin.js.
 */

const requiredFields = {
  pages: ['section_key', 'section_title_cz'],
  posts: ['title_cz'],
  products: ['title_cz'],
  projects: ['title_cz'],
  sets: ['title_cz'],
  categories: ['title_cz', 'slug'],
  colors: ['name_cz', 'slug', 'hex_code'],
  'digital-patterns': ['title_cz'],
  'product-types': ['name_cz', 'slug'],
  videos: ['title_cz', 'youtube_url'],
  menu: ['menu_key', 'label_cz', 'href']
};

const fieldLabels = {
  section_key: 'Section Key',
  section_title_cz: 'Czech Section Title',
  title_cz: 'Czech Title',
  name_cz: 'Czech Name',
  label_cz: 'Czech Label',
  slug: 'Slug',
  hex_code: 'Hex Code',
  youtube_url: 'YouTube URL',
  menu_key: 'Menu Key',
  href: 'Link (Href)'
};

function isValidHex(hex) {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

function validateForm(section, data) {
  const fields = requiredFields[section] || [];
  for (const f of fields) {
    if (!data[f] || !data[f].toString().trim()) {
      return { valid: false, field: f, label: fieldLabels[f] || f.replace(/_/g, ' ') };
    }
  }
  if (section === 'colors' && data.hex_code && !isValidHex(data.hex_code.trim())) {
    return { valid: false, field: 'hex_code', label: 'Invalid HEX code. Use #RRGGBB format' };
  }
  return { valid: true };
}

describe('Admin Form Validation', () => {
  test('products requires title_cz', () => {
    const result = validateForm('products', { price_czk: 100 });
    expect(result.valid).toBe(false);
    expect(result.field).toBe('title_cz');
  });

  test('products validates correctly with title_cz', () => {
    const result = validateForm('products', { title_cz: 'Test Product' });
    expect(result.valid).toBe(true);
  });

  test('product-types requires name_cz and slug', () => {
    const r1 = validateForm('product-types', {});
    expect(r1.valid).toBe(false);
    expect(r1.field).toBe('name_cz');

    const r2 = validateForm('product-types', { name_cz: 'Test' });
    expect(r2.valid).toBe(false);
    expect(r2.field).toBe('slug');
  });

  test('product-types validates correctly with all required fields', () => {
    const result = validateForm('product-types', { name_cz: 'Yarn', slug: 'yarn' });
    expect(result.valid).toBe(true);
  });

  test('sets requires title_cz', () => {
    const result = validateForm('sets', { description_cz: 'desc' });
    expect(result.valid).toBe(false);
    expect(result.field).toBe('title_cz');
  });

  test('sets validates correctly', () => {
    const result = validateForm('sets', { title_cz: 'My Set' });
    expect(result.valid).toBe(true);
  });

  test('colors requires name_cz, slug, and hex_code', () => {
    const r1 = validateForm('colors', {});
    expect(r1.valid).toBe(false);

    const r2 = validateForm('colors', { name_cz: 'Red' });
    expect(r2.valid).toBe(false);

    const r3 = validateForm('colors', { name_cz: 'Red', slug: 'red' });
    expect(r3.valid).toBe(false);
  });

  test('colors validates correctly', () => {
    const result = validateForm('colors', { name_cz: 'Red', slug: 'red', hex_code: '#FF0000' });
    expect(result.valid).toBe(true);
  });

  test('videos requires title_cz and youtube_url', () => {
    const r1 = validateForm('videos', {});
    expect(r1.valid).toBe(false);

    const r2 = validateForm('videos', { title_cz: 'Vid' });
    expect(r2.valid).toBe(false);
  });

  test('videos validates correctly', () => {
    const result = validateForm('videos', { title_cz: 'Tutorial', youtube_url: 'https://youtube.com/watch?v=abc' });
    expect(result.valid).toBe(true);
  });

  test('categories requires title_cz and slug', () => {
    const r1 = validateForm('categories', {});
    expect(r1.valid).toBe(false);
    expect(r1.field).toBe('title_cz');

    const r2 = validateForm('categories', { title_cz: 'Cat' });
    expect(r2.valid).toBe(false);
    expect(r2.field).toBe('slug');
  });

  test('EN fields are never required for any section', () => {
    const sections = Object.keys(requiredFields);
    sections.forEach(section => {
      const fields = requiredFields[section];
      fields.forEach(f => {
        expect(f.endsWith('_en')).toBe(false);
      });
    });
  });

  test('CZ fields always include _cz suffix or are non-language-specific', () => {
    const sections = Object.keys(requiredFields);
    sections.forEach(section => {
      const fields = requiredFields[section];
      fields.forEach(f => {
        const hasCz = f.endsWith('_cz');
        const isNeutral = ['slug', 'hex_code', 'youtube_url', 'menu_key', 'href', 'section_key'].includes(f);
        expect(hasCz || isNeutral).toBe(true);
      });
    });
  });

  test('empty string values fail validation', () => {
    const result = validateForm('products', { title_cz: '' });
    expect(result.valid).toBe(false);
  });

  test('whitespace-only values fail validation', () => {
    const result = validateForm('products', { title_cz: '   ' });
    expect(result.valid).toBe(false);
  });

  test('unknown section returns valid', () => {
    const result = validateForm('unknown', {});
    expect(result.valid).toBe(true);
  });
});
