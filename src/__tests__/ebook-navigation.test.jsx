import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DesktopNavbar from '../components/DesktopNavbar';
import MobileNavbar from '../components/MobileNavbar';
import Navbar from '../components/Navbar';

describe('ebook navigation', () => {
  it('uses the existing desktop nav and marks both library and ebook details active', () => {
    render(<MemoryRouter initialEntries={['/ebooks/book-1']}><DesktopNavbar /></MemoryRouter>);
    const link = within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'EBOOKS' });
    expect(link).toHaveAttribute('href', '/ebooks');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveClass('text-[#0a7c1b]');
  });

  it('includes ebooks in the mobile drawer and closes it on navigation', () => {
    render(<MemoryRouter initialEntries={['/ebooks/book-1']}><MobileNavbar /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    const link = within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('link', { name: 'EBOOKS' });
    expect(link).toHaveAttribute('aria-current', 'page');
    fireEvent.click(link);
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('makes ebooks discoverable in existing mobile page search', () => {
    render(<MemoryRouter><MobileNavbar /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Search pages' }), { target: { value: 'ebook' } });
    expect(within(screen.getByRole('dialog', { name: 'Search' })).getByRole('link', { name: 'EBOOKS' })).toHaveAttribute('href', '/ebooks');
  });

  it('keeps the tablet navigation accessible instead of overflowing desktop links', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    vi.stubGlobal('matchMedia', matchMedia);
    const { unmount } = render(<MemoryRouter><Navbar /></MemoryRouter>);
    expect(matchMedia).toHaveBeenCalledWith('(max-width: 1279px)');
    expect(screen.getByRole('button', { name: 'Open navigation menu' })).toBeInTheDocument();
    unmount();
    vi.unstubAllGlobals();
  });
});
