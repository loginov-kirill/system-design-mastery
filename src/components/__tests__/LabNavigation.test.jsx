/* eslint-disable no-unused-vars */
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LabNavigation from '../LabNavigation';
import { AppProvider } from '../../context/AppContext';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';

describe('LabNavigation Component', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders nothing if current path is not a lab route', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/']}>
        <AppProvider>
          <LabNavigation />
        </AppProvider>
      </MemoryRouter>
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders navigation buttons for a valid lab route', () => {
    render(
      <MemoryRouter initialEntries={['/learn/dns']}>
        <AppProvider>
          <LabNavigation />
        </AppProvider>
      </MemoryRouter>
    );

    // Should have favorite, complete, and next buttons on the first lab (no previous)
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBe(3);
    expect(screen.getByTitle('Save to Favorites')).toBeInTheDocument();
    expect(screen.getByTitle('Mark System as Complete')).toBeInTheDocument();
    expect(screen.getByTitle('Next System: Client-Server Model')).toBeInTheDocument();
  });

  it('marks lab as complete when complete button is clicked', () => {
    render(
      <MemoryRouter initialEntries={['/learn/dns']}>
        <AppProvider>
          <LabNavigation />
        </AppProvider>
      </MemoryRouter>
    );

    // Complete button has title "Mark System as Complete"
    const completeBtn = screen.getByTitle('Mark System as Complete');
    expect(completeBtn).toBeInTheDocument();

    act(() => {
      fireEvent.click(completeBtn);
    });

    // Button should change to "System Completed" status div
    expect(screen.getByTitle('System Completed')).toBeInTheDocument();
  });

  it('navigates to next lab when next button is clicked', () => {
    render(
      <MemoryRouter initialEntries={['/learn/dns']}>
        <AppProvider>
          <Routes>
            <Route path="/learn/dns" element={<LabNavigation />} />
            <Route path="/learn/client-server" element={<div>Client Server Lab Page</div>} />
          </Routes>
        </AppProvider>
      </MemoryRouter>
    );

    const nextBtn = screen.getByTitle('Next System: Client-Server Model');
    expect(nextBtn).toBeInTheDocument();

    act(() => {
      fireEvent.click(nextBtn);
    });

    expect(screen.getByText('Client Server Lab Page')).toBeInTheDocument();
  });
});
