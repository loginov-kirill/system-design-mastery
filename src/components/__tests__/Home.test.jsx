import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import React from 'react';
import Home from '../../pages/Home';
import { AppProvider } from '../../context/AppContext';

describe('Home Page', () => {
  it('hides unfinished Whiteboard CTA and Challenge cards while dimming Sandbox & Challenges track', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Home />
        </AppProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', { name: /Open Whiteboard/i })).toBeNull();
    expect(screen.queryByText('Fix the SPOF')).toBeNull();

    const sandboxTrack = screen.getByText('Sandbox & Challenges').closest('[aria-disabled="true"]');
    expect(sandboxTrack).not.toBeNull();
    expect(sandboxTrack).toHaveTextContent('Soon');
  });

  it('renders minimalist footer with copyright and author contact links', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Home />
        </AppProvider>
      </MemoryRouter>
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(/All rights reserved/i);
    expect(footer).toHaveTextContent(/Kirill Login/i);
    expect(screen.getByRole('link', { name: /Contact on X/i })).toHaveAttribute(
      'href',
      'https://x.com/solotounicorn'
    );
    expect(screen.getByRole('link', { name: /Get 12 Free Agent Skills/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://solotounicorn.com/resources?pack=starter')
    );
  });
});
