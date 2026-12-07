import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from '../Navbar';
import { describe, it, expect } from 'vitest';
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

  it('renders active Labs and Whiteboard links while keeping Challenges gated with Soon', () => {
    render(
      <MemoryRouter>
        <Navbar toggleSidebar={() => {}} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Labs/i })).toHaveAttribute('href', '/learn/dns');
    expect(screen.getByRole('link', { name: /Whiteboard/i })).toHaveAttribute(
      'href',
      '/whiteboard'
    );
    expect(screen.queryByRole('link', { name: /Challenges/i })).toBeNull();

    const challengesTab = screen.getByTitle(/Architecture Challenges/i);
    expect(challengesTab).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Soon')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /GitHub repository/i })).toHaveAttribute(
      'href',
      'https://github.com/loginov-kirill/system-design-mastery'
    );
  });
});
