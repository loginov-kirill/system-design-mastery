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

  it('renders Home and Whiteboard links', () => {
    render(
      <MemoryRouter>
        <Navbar toggleSidebar={() => {}} />
      </MemoryRouter>
    );
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Whiteboard')).toBeInTheDocument();
  });
});
