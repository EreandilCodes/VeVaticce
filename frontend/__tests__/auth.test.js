import { jest } from '@jest/globals';
import { redirectToLogin, safeFetch } from '../js/auth.js';

describe('auth helpers', () => {
  let consoleErrorSpy;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    global.fetch = jest.fn();
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  test('safeFetch clears auth and redirects on protected 401 responses', async () => {
    localStorage.setItem('token', 'expired-token');
    fetch.mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Invalid token' })
    });

    await expect(safeFetch('http://localhost:3001/api/pages/admin/all')).rejects.toThrow('Invalid token');

    expect(localStorage.getItem('token')).toBeNull();
    expect(sessionStorage.getItem('auth_redirect_message')).toBe('Invalid token');
  });

  test('safeFetch does not redirect on login failure', async () => {
    localStorage.setItem('token', 'stale-token');
    fetch.mockResolvedValue({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Invalid credentials' })
    });

    await expect(safeFetch('http://localhost:3001/api/auth/login', { method: 'POST' })).rejects.toThrow('Invalid credentials');

    expect(localStorage.getItem('token')).toBe('stale-token');
    expect(sessionStorage.getItem('auth_redirect_message')).toBeNull();
  });

  test('redirectToLogin stores the message and navigates to login', () => {
    localStorage.setItem('token', 'token');

    redirectToLogin('Please log in again.');

    expect(localStorage.getItem('token')).toBeNull();
    expect(sessionStorage.getItem('auth_redirect_message')).toBe('Please log in again.');
  });
});
