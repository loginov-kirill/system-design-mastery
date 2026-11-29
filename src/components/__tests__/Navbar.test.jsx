/* eslint-disable no-unused-vars */
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../Navbar';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';

describe('Navbar', () => {
  it('renders the brand name', () => {
    render(
      <MemoryRouter>
        <Navbar toggleSidebar={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText(/SYSTEM/i)).toBeInTheDocument();
    expect(screen.getByText(/BLOCKS/i)).toBeInTheDocument();
  });

  it('keeps Labs active and dims Whiteboard and Challenges with Soon badges', () => {
    render(
      <MemoryRouter>
        <Navbar toggleSidebar={() => {}} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Labs/i })).toHaveAttribute('href', '/learn/dns');
    expect(screen.queryByRole('link', { name: /Whiteboard/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /Challenges/i })).toBeNull();

    const whiteboardTab = screen.getByTitle(/Whiteboard Sandbox/i);
    const challengesTab = screen.getByTitle(/Architecture Challenges/i);
    expect(whiteboardTab).toHaveAttribute('aria-disabled', 'true');
    expect(challengesTab).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByText('Soon').length).toBeGreaterThanOrEqual(2);
  });
});
