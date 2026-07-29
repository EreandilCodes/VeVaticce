/**
 * Tests for color selection logic in admin panel.
 * These test the mutual exclusion rules between "No Color" and individual colors.
 */

function isValidHex(hex) {
  return /^#[0-9A-Fa-f]{6}$/.test(hex);
}

function initColorPickerSim() {
  const picker = document.getElementById('colorPicker');
  const hexInput = document.getElementById('hexInput');
  const preview = document.getElementById('colorPreview');
  const error = document.getElementById('hexError');
  if (!picker || !hexInput || !preview || !error) return;

  function setPreview(color) {
    preview.style.background = color;
  }

  function showError(show) {
    error.style.display = show ? 'block' : 'none';
    hexInput.classList.toggle('form-input--error', show);
  }

  function syncFromHex() {
    const val = hexInput.value.trim();
    if (isValidHex(val)) {
      showError(false);
      setPreview(val);
      picker.value = val;
    } else if (val === '') {
      showError(false);
      hexInput.classList.remove('form-input--error');
    } else {
      showError(true);
    }
  }

  function syncFromPicker() {
    const val = picker.value;
    hexInput.value = val;
    showError(false);
    setPreview(val);
  }

  picker.addEventListener('input', syncFromPicker);
  hexInput.addEventListener('input', syncFromHex);
  syncFromHex();
}

describe('isValidHex', () => {
  test('accepts valid 6-digit hex codes with hash', () => {
    expect(isValidHex('#FF0000')).toBe(true);
    expect(isValidHex('#00ff00')).toBe(true);
    expect(isValidHex('#AaBbCc')).toBe(true);
    expect(isValidHex('#123456')).toBe(true);
  });

  test('rejects hex codes without hash', () => {
    expect(isValidHex('FF0000')).toBe(false);
  });

  test('rejects hex codes with wrong length', () => {
    expect(isValidHex('#FFF')).toBe(false);
    expect(isValidHex('#FFFFFFF')).toBe(false);
    expect(isValidHex('#FF')).toBe(false);
  });

  test('rejects invalid characters', () => {
    expect(isValidHex('#GGGGGG')).toBe(false);
    expect(isValidHex('#zzzzzz')).toBe(false);
  });

  test('rejects empty string', () => {
    expect(isValidHex('')).toBe(false);
  });
});

describe('Admin Color Picker', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <input type="color" id="colorPicker" value="#ffffff">
      <input name="hex_code" id="hexInput" value="#FFFFFF">
      <span class="color-dot color-preview" id="colorPreview" style="background:#ffffff;"></span>
      <div id="hexError" style="display:none;">Invalid HEX code</div>
    `;
  });

  test('initializes with default white color', () => {
    initColorPickerSim();
    const hexInput = document.getElementById('hexInput');
    const preview = document.getElementById('colorPreview');
    expect(hexInput.value).toBe('#FFFFFF');
    expect(preview.style.background).toBe('rgb(255, 255, 255)');
  });

  test('typing valid hex updates preview and picker', () => {
    initColorPickerSim();
    const hexInput = document.getElementById('hexInput');
    const picker = document.getElementById('colorPicker');
    const preview = document.getElementById('colorPreview');
    const error = document.getElementById('hexError');

    hexInput.value = '#FF0000';
    hexInput.dispatchEvent(new Event('input'));

    expect(picker.value).toBe('#ff0000');
    expect(preview.style.background).toBe('rgb(255, 0, 0)');
    expect(error.style.display).toBe('none');
  });

  test('typing invalid hex shows error', () => {
    initColorPickerSim();
    const hexInput = document.getElementById('hexInput');
    const error = document.getElementById('hexError');

    hexInput.value = '#GGGGGG';
    hexInput.dispatchEvent(new Event('input'));

    expect(error.style.display).toBe('block');
    expect(hexInput.classList.contains('form-input--error')).toBe(true);
  });

  test('clearing hex removes error and resets error style', () => {
    initColorPickerSim();
    const hexInput = document.getElementById('hexInput');
    const error = document.getElementById('hexError');

    hexInput.value = '#GGGGGG';
    hexInput.dispatchEvent(new Event('input'));
    expect(error.style.display).toBe('block');

    hexInput.value = '';
    hexInput.dispatchEvent(new Event('input'));
    expect(error.style.display).toBe('none');
    expect(hexInput.classList.contains('form-input--error')).toBe(false);
  });

  test('picker selection updates hex input and preview', () => {
    initColorPickerSim();
    const picker = document.getElementById('colorPicker');
    const hexInput = document.getElementById('hexInput');
    const preview = document.getElementById('colorPreview');
    const error = document.getElementById('hexError');

    picker.value = '#00FF00';
    picker.dispatchEvent(new Event('input'));

    // jsdom lowercases color picker values
    expect(hexInput.value).toBe('#00ff00');
    expect(preview.style.background).toBe('rgb(0, 255, 0)');
    expect(error.style.display).toBe('none');
  });
});

describe('Admin Color Selection Logic', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="productColorCheckboxes">
        <label class="form-check color-checkbox">
          <input type="checkbox" name="color_ids" value="1">
          <span class="color-dot" style="background:#FF0000;"></span> Red
        </label>
        <label class="form-check color-checkbox">
          <input type="checkbox" name="color_ids" value="2">
          <span class="color-dot" style="background:#00FF00;"></span> Green
        </label>
        <label class="form-check color-checkbox">
          <input type="checkbox" name="color_ids" value="3">
          <span class="color-dot" style="background:#0000FF;"></span> Blue
        </label>
      </div>
      <label class="form-check">
        <input type="checkbox" id="noColorCheckbox" checked> No Color
      </label>
    `;

    // Simulate the behavior from admin.js loadColorCheckboxes
    const noColor = document.getElementById('noColorCheckbox');
    const container = document.getElementById('productColorCheckboxes');

    noColor.addEventListener('change', function () {
      if (this.checked) {
        container.querySelectorAll('input[name="color_ids"]').forEach(cb => cb.checked = false);
      }
    });

    container.querySelectorAll('input[name="color_ids"]').forEach(cb => {
      cb.addEventListener('change', function () {
        if (this.checked) noColor.checked = false;
      });
    });
  });

  test('No Color is checked by default, all colors unchecked', () => {
    const noColor = document.getElementById('noColorCheckbox');
    expect(noColor.checked).toBe(true);

    document.querySelectorAll('input[name="color_ids"]').forEach(cb => {
      expect(cb.checked).toBe(false);
    });
  });

  test('selecting a color unchecks No Color', () => {
    const red = document.querySelector('input[name="color_ids"][value="1"]');
    red.click();

    expect(red.checked).toBe(true);
    const noColor = document.getElementById('noColorCheckbox');
    expect(noColor.checked).toBe(false);
  });

  test('selecting No Color clears all color selections', () => {
    const red = document.querySelector('input[name="color_ids"][value="1"]');
    const green = document.querySelector('input[name="color_ids"][value="2"]');
    red.checked = true;
    green.checked = true;

    const noColor = document.getElementById('noColorCheckbox');
    noColor.checked = true;
    noColor.dispatchEvent(new Event('change'));

    expect(noColor.checked).toBe(true);
    expect(red.checked).toBe(false);
    expect(green.checked).toBe(false);
  });

  test('multiple colors can be selected simultaneously', () => {
    const red = document.querySelector('input[name="color_ids"][value="1"]');
    const green = document.querySelector('input[name="color_ids"][value="2"]');
    const blue = document.querySelector('input[name="color_ids"][value="3"]');

    red.checked = true;
    red.dispatchEvent(new Event('change'));
    green.checked = true;
    green.dispatchEvent(new Event('change'));
    blue.checked = true;
    blue.dispatchEvent(new Event('change'));

    expect(red.checked).toBe(true);
    expect(green.checked).toBe(true);
    expect(blue.checked).toBe(true);
  });

  test('clicking No Color after selecting colors clears all', () => {
    const red = document.querySelector('input[name="color_ids"][value="1"]');
    red.checked = true;
    red.dispatchEvent(new Event('change'));

    const noColor = document.getElementById('noColorCheckbox');
    noColor.click();

    expect(red.checked).toBe(false);
    expect(noColor.checked).toBe(true);
  });
});
