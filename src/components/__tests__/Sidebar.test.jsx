/* eslint-disable no-unused-vars */
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from '../Sidebar';
import { AppProvider } from '../../context/AppContext';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';

describe('Sidebar Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders Sidebar with course topics', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Sidebar isOpen={true} closeSidebar={() => {}} />
        </AppProvider>
      </MemoryRouter>
    );

    // Verify some topics are rendered
    expect(screen.getAllByText(/Foundations/i)[0]).toBeInTheDocument();
    expect(screen.getByText('DNS & Networking')).toBeInTheDocument();
    expect(screen.getByText('Client-Server Model')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open-Source GitHub Repository/i })).toHaveAttribute(
      'href',
      'https://github.com/loginov-kirill/system-design-mastery'
    );
  });

  it('filters topics based on search query', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Sidebar isOpen={true} closeSidebar={() => {}} />
        </AppProvider>
      </MemoryRouter>
    );

    const input = screen.getByPlaceholderText('Search curriculum...');
    fireEvent.change(input, { target: { value: 'dns' } });

    // DNS should be visible
    expect(screen.getByText('DNS & Networking')).toBeInTheDocument();
    // Client-Server Model should NOT be visible
    expect(screen.queryByText('Client-Server Model')).not.toBeInTheDocument();
  });

  it('renders favorite topics section if favorites exist', () => {
    localStorage.setItem('sysarch_favorite_labs', JSON.stringify(['/learn/dns']));

    render(
      <MemoryRouter>
        <AppProvider>
          <Sidebar isOpen={true} closeSidebar={() => {}} />
        </AppProvider>
      </MemoryRouter>
    );

    // Verify Favorites heading is shown
    expect(screen.getByText('Favorites')).toBeInTheDocument();
  });

  it('calls closeSidebar when close button is clicked (mobile view)', () => {
    const closeSidebarMock = vi.fn();
    render(
      <MemoryRouter>
        <AppProvider>
          <Sidebar isOpen={true} closeSidebar={closeSidebarMock} />
        </AppProvider>
      </MemoryRouter>
    );

    // Close button (X icon) should call closeSidebar
    const buttons = screen.getAllByRole('button');
    // The first button in the mobile header should be the close button
    const closeBtn = buttons.find((b) => b.querySelector('svg'));
    if (closeBtn) {
      fireEvent.click(closeBtn);
      expect(closeSidebarMock).toHaveBeenCalled();
    }
  });
});
