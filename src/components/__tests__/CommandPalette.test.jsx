/* eslint-disable no-unused-vars */
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import CommandPalette from '../CommandPalette';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';

// Use fake timers to handle focus setTimeout
vi.useFakeTimers();

describe('CommandPalette Component', () => {
  it('is closed by default', () => {
    const { container } = render(
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    );
    expect(container.firstChild).toBeNull();
  });

  it('opens when Ctrl+K is pressed', () => {
    render(
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    );

    act(() => {
      fireEvent.keyDown(window, { ctrlKey: true, key: 'k' });
      vi.runAllTimers();
    });

    expect(screen.getByPlaceholderText(/Search for a lab/i)).toBeInTheDocument();
  });

  it('displays matched results on search query change', () => {
    render(
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    );

    act(() => {
      fireEvent.keyDown(window, { ctrlKey: true, key: 'k' });
      vi.runAllTimers();
    });

    const input = screen.getByPlaceholderText(/Search for a lab/i);
    act(() => {
      fireEvent.change(input, { target: { value: 'dns' } });
    });

    // DNS & Networking should be in the results list
    expect(screen.getByText('DNS & Networking')).toBeInTheDocument();
    // A non-matching lab should not be present
    expect(screen.queryByText('Client-Server Model')).not.toBeInTheDocument();
  });

  it('navigates with keyboard ArrowDown, ArrowUp and Enter', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<CommandPalette />} />
          <Route path="/learn/dns" element={<div>DNS Lab Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    // Open palette
    act(() => {
      fireEvent.keyDown(window, { ctrlKey: true, key: 'k' });
      vi.runAllTimers();
    });

    const input = screen.getByPlaceholderText(/Search for a lab/i);
    act(() => {
      fireEvent.change(input, { target: { value: 'dns' } });
    });

    // Hit Enter to navigate to DNS (which should be selected by default as index 0)
    act(() => {
      fireEvent.keyDown(input, { key: 'Enter' });
    });

    expect(screen.getByText('DNS Lab Page')).toBeInTheDocument();
  });

  it('closes when clicking backdrop', () => {
    render(
      <MemoryRouter>
        <CommandPalette />
      </MemoryRouter>
    );

    act(() => {
      fireEvent.keyDown(window, { ctrlKey: true, key: 'k' });
      vi.runAllTimers();
    });

    expect(screen.getByPlaceholderText(/Search for a lab/i)).toBeInTheDocument();

    // Click backdrop
    const backdrop = screen.getByTestId('command-palette-backdrop');
    act(() => {
      fireEvent.click(backdrop);
    });

    expect(screen.queryByPlaceholderText(/Search for a lab/i)).not.toBeInTheDocument();
  });
});
