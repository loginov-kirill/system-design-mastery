import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import { AppProvider, useAppContext } from './AppContext';

// A simple test component to consume the context
function TestComponent() {
  const { completedLabs, markLabCompleted, favoriteLabs, toggleFavoriteLab, theme, toggleTheme } =
    useAppContext();

  return (
    <div>
      <div data-testid="completed-count">{completedLabs.length}</div>
      <div data-testid="favorite-count">{favoriteLabs.length}</div>
      <div data-testid="active-theme">{theme}</div>
      <button onClick={() => markLabCompleted('/learn/test')} data-testid="complete-btn">
        Complete
      </button>
      <button onClick={() => toggleFavoriteLab('/learn/test')} data-testid="favorite-btn">
        Favorite
      </button>
      <button onClick={toggleTheme} data-testid="theme-btn">
        Toggle Theme
      </button>
    </div>
  );
}

describe('AppContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides default empty arrays for completed and favorite labs', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    expect(screen.getByTestId('completed-count')).toHaveTextContent('0');
    expect(screen.getByTestId('favorite-count')).toHaveTextContent('0');
  });

  it('allows marking a lab as completed', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    act(() => {
      screen.getByTestId('complete-btn').click();
    });

    expect(screen.getByTestId('completed-count')).toHaveTextContent('1');
  });

  it('allows toggling a favorite lab', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    // Toggle on
    act(() => {
      screen.getByTestId('favorite-btn').click();
    });
    expect(screen.getByTestId('favorite-count')).toHaveTextContent('1');

    // Toggle off
    act(() => {
      screen.getByTestId('favorite-btn').click();
    });
    expect(screen.getByTestId('favorite-count')).toHaveTextContent('0');
  });

  it('persists and toggles architectural theme between dark and light', () => {
    render(
      <AppProvider>
        <TestComponent />
      </AppProvider>
    );

    expect(screen.getByTestId('active-theme')).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    act(() => {
      screen.getByTestId('theme-btn').click();
    });

    expect(screen.getByTestId('active-theme')).toHaveTextContent('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('sysarch_theme')).toBe('light');
  });
});
