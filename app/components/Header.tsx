// app/components/Header.tsx
// Updated to include authentication dropdown

'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LocalizedLink from './LocalizedLink';
import { useLocalizedPath } from '../i18n/useLocalizedPath';
import { useLocalizedRouter } from '../i18n/useLocalizedRouter';
import { Search, User, ShoppingCart, Menu, X, LogOut, User as UserIcon, BookOpen, ReceiptText } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';
import CurrencySelector from './CurrencySelector';
import { useTranslations } from '../i18n/LanguageContext';
import { useAuth } from '../lib/AuthContext';
import { useLocalCart } from '../lib/localCart';

export default function Header() {
  const router = useRouter();
  const localizedPath = useLocalizedPath();
  const localizedRouter = useLocalizedRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { totalItems } = useLocalCart();

  const t = useTranslations('nav');
  const tCommon = useTranslations('common');
  const tCatalog = useTranslations('catalog');
  const { isAuthenticated, user, logout } = useAuth();

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery('');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsMenuOpen(false);
    closeSearch();
    localizedRouter.push('/catalog', `q=${encodeURIComponent(q)}`);
  };

  const toggleSearch = () => {
    setIsSearchOpen((open) => {
      const next = !open;
      if (next) {
        setIsDropdownOpen(false);
        setIsMenuOpen(false);
      }
      return next;
    });
  };

  const navLinks = [
    { href: '/catalog', label: t('catalog') },
    { href: '/resources', label: t('resources') },
    { href: '/contact', label: t('contact') },
  ];

  // Close account dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when the strip opens; Escape closes it
  useEffect(() => {
    if (!isSearchOpen) return;
    searchInputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeSearch();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  const handleLogout = () => {
    logout();
    setIsDropdownOpen(false);
    router.push(localizedPath('/'));
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 bg-parchment/95 backdrop-blur-sm shadow-sm border-b border-parchment-dark/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <LocalizedLink href="/" className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 md:w-12 md:h-12 relative">
              <img
                src="/images/church_logo.png"
                alt="Church Bookstore"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="hidden lg:block text-lg font-bold text-ink">
              {t('title')}
            </span>
          </LocalizedLink>

          {/* Desktop Navigation — lg+ only; tablet uses the menu */}
          <nav className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <LocalizedLink
                key={link.href}
                href={link.href}
                className="text-ink hover:text-burgundy transition-colors font-medium"
              >
                {link.label}
              </LocalizedLink>
            ))}
          </nav>

          {/* Right Side Icons */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Search toggle → expands labeled field below */}
            <button
              type="button"
              onClick={toggleSearch}
              className="p-2 hover:bg-parchment-dark/30 rounded-full transition-colors"
              aria-label={tCommon('search')}
              aria-expanded={isSearchOpen}
              aria-controls="header-search-panel"
            >
              {isSearchOpen ? (
                <X className="w-5 h-5 text-ink" />
              ) : (
                <Search className="w-5 h-5 text-ink" />
              )}
            </button>

            {/* Language Switcher */}
            <div className="hidden sm:block">
              <LanguageSwitcher compact />
            </div>

            {/* Currency Selector */}
            <div className="hidden sm:block">
              <CurrencySelector />
            </div>

            {/* Account - Login or Dropdown */}
            {isAuthenticated ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => {
                    setIsDropdownOpen(!isDropdownOpen);
                    setIsSearchOpen(false);
                  }}
                  className="hidden sm:flex p-2 hover:bg-parchment-dark/30 rounded-full transition-colors items-center gap-2"
                  aria-label={t('account')}
                >
                  <User className="w-5 h-5 text-ink" />
                  {user?.first_name && (
                    <span className="hidden xl:inline text-sm text-ink">{user.first_name}</span>
                  )}
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-parchment-light rounded-lg shadow-lg py-2 z-50 border">
                    <LocalizedLink
                      href="/profile"
                      className="flex items-center gap-2 px-4 py-2 text-ink hover:bg-parchment-dark/20 transition-colors"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <UserIcon className="w-4 h-4" />
                      {t('myProfile')}
                    </LocalizedLink>
                    <LocalizedLink
                      href="/orders"
                      className="flex items-center gap-2 px-4 py-2 text-ink hover:bg-parchment-dark/20 transition-colors"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <ReceiptText className="w-4 h-4" />
                      {t('myOrders')}
                    </LocalizedLink>
                    <LocalizedLink
                      href="/bookshelf"
                      className="flex items-center gap-2 px-4 py-2 text-ink hover:bg-parchment-dark/20 transition-colors"
                      onClick={() => setIsDropdownOpen(false)}
                    >
                      <BookOpen className="w-4 h-4" />
                      {t('bookshelf')}
                    </LocalizedLink>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-4 py-2 text-burgundy hover:bg-burgundy/10 transition-colors w-full"
                    >
                      <LogOut className="w-4 h-4" />
                      {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <LocalizedLink
                href="/login"
                className="hidden sm:flex p-2 hover:bg-parchment-dark/30 rounded-full transition-colors"
                aria-label={t('account')}
              >
                <User className="w-5 h-5 text-ink" />
              </LocalizedLink>
            )}

            {/* Cart */}
            <LocalizedLink
              href="/cart"
              className="flex items-center gap-1 p-2 hover:bg-parchment-dark/30 rounded-full transition-colors relative"
              aria-label={t('cart')}
            >
              <ShoppingCart className="w-5 h-5 text-ink" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-gold text-ink text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  {totalItems}
                </span>
              )}
            </LocalizedLink>

            {/* Tablet/phone menu */}
            <button
              type="button"
              className="lg:hidden p-2 hover:bg-parchment-dark/30 rounded-full transition-colors"
              onClick={() => {
                setIsMenuOpen(!isMenuOpen);
                setIsSearchOpen(false);
              }}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? tCommon('close') : tCommon('menu')}
            >
              {isMenuOpen ? (
                <X className="w-6 h-6 text-ink" />
              ) : (
                <Menu className="w-6 h-6 text-ink" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable search strip → /catalog?q= */}
      {isSearchOpen && (
        <div
          id="header-search-panel"
          className="border-t border-parchment-dark/30 bg-parchment-light"
        >
          <form
            onSubmit={handleSearch}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex gap-2"
            role="search"
          >
            <label htmlFor="header-search" className="sr-only">
              {tCommon('search')}
            </label>
            <div className="relative flex-grow min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-muted"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="header-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tCatalog('hero.searchPlaceholder')}
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-white border border-parchment-dark/40 text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-burgundy focus:border-burgundy"
              />
            </div>
            <button
              type="submit"
              className="shrink-0 px-4 py-2.5 rounded-lg bg-gold text-ink text-sm font-medium hover:bg-gold-light transition-colors"
            >
              {tCommon('search')}
            </button>
          </form>
        </div>
      )}

      {/* Tablet/phone menu */}
      {isMenuOpen && (
        <div className="lg:hidden bg-parchment-light border-t">
          <nav className="flex flex-col py-4">
            {navLinks.map((link) => (
              <LocalizedLink
                key={link.href}
                href={link.href}
                className="px-4 py-3 text-ink hover:bg-parchment-dark/20 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </LocalizedLink>
            ))}
            <div className="px-4 py-3 border-t">
              <p className="text-sm text-ink-muted mb-2">{t('selectLanguage')}</p>
              <LanguageSwitcher />
            </div>
            <div className="px-4 py-3 border-t">
              <p className="text-sm text-ink-muted mb-2">{t('selectCurrency')}</p>
              <CurrencySelector />
            </div>
            {isAuthenticated ? (
              <>
                <LocalizedLink
                  href="/profile"
                  className="px-4 py-3 text-ink hover:bg-parchment-dark/20 transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {t('myProfile')}
                </LocalizedLink>
                <LocalizedLink
                  href="/orders"
                  className="px-4 py-3 text-ink hover:bg-parchment-dark/20 transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {t('myOrders')}
                </LocalizedLink>
                <LocalizedLink
                  href="/bookshelf"
                  className="px-4 py-3 text-ink hover:bg-parchment-dark/20 transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {t('bookshelf')}
                </LocalizedLink>
                <button
                  onClick={() => {
                    handleLogout();
                    setIsMenuOpen(false);
                  }}
                  className="px-4 py-3 text-burgundy hover:bg-burgundy/10 transition-colors text-left"
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <LocalizedLink
                href="/login"
                className="px-4 py-3 text-ink hover:bg-parchment-dark/20 transition-colors"
                onClick={() => setIsMenuOpen(false)}
              >
                {t('account')}
              </LocalizedLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
