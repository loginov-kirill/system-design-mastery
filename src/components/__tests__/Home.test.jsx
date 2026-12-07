import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import React from 'react';
import Home from '../../pages/Home';
import { AppProvider } from '../../context/AppContext';

describe('Home Page', () => {
  it('exposes Open Whiteboard CTA and Architecture Whiteboard track while hiding unfinished Challenges', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Home />
        </AppProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Open Whiteboard/i })).toHaveAttribute(
      'href',
      '/whiteboard'
    );
    expect(screen.getByRole('link', { name: /Architecture Whiteboard/i })).toHaveAttribute(
      'href',
      '/whiteboard'
    );
    expect(screen.queryByText('Fix the SPOF')).toBeNull();
  });

  it('renders minimalist footer with MIT license, creator attribution, and open-source GitHub repo link', () => {
    render(
      <MemoryRouter>
        <AppProvider>
          <Home />
        </AppProvider>
      </MemoryRouter>
    );

    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(/MIT Open Source/i);
    expect(footer).toHaveTextContent(/Kirill Login/i);
    expect(screen.getByRole('link', { name: /View source on GitHub/i })).toHaveAttribute(
      'href',
      'https://github.com/loginov-kirill/system-design-mastery'
    );
    expect(screen.getByRole('link', { name: /Contact on X/i })).toHaveAttribute(
      'href',
      'https://x.com/solotounicorn'
    );
    expect(screen.getByRole('link', { name: /GitHub repository/i })).toHaveAttribute(
      'href',
      'https://github.com/loginov-kirill/system-design-mastery'
    );
    expect(screen.getByRole('link', { name: /Get 12 Free Agent Skills/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://solotounicorn.com/resources?pack=starter')
    );
  });
});
