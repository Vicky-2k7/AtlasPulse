import { describe, expect, it, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function Toggle() {
  const { resolved, theme, toggle, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="resolved">{resolved}</span>
      <span data-testid="choice">{theme}</span>
      <button type="button" onClick={toggle}>
        toggle
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        system
      </button>
    </div>
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset['theme'] = 'dark';
  });

  it('defaults to dark and applies the attribute', () => {
    render(
      <ThemeProvider>
        <Toggle />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');
  });

  it('toggles to light and persists the choice', async () => {
    render(
      <ThemeProvider>
        <Toggle />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'toggle' }));
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.dataset['theme']).toBe('light');
    expect(window.localStorage.getItem('atlaspulse.theme')).toBe('"light"');
  });

  it('supports the system preference', async () => {
    render(
      <ThemeProvider>
        <Toggle />
      </ThemeProvider>,
    );
    await act(async () => {
      await userEvent.click(screen.getByRole('button', { name: 'system' }));
    });
    expect(screen.getByTestId('choice')).toHaveTextContent('system');
  });
});
