// app/components/Hero.tsx
// Hero component with translations

'use client';

import { useState } from 'react';
import LocalizedLink from './LocalizedLink';
import ProductImage from './ProductImage';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from '../i18n/LanguageContext';
import { Book } from '../types';
import { buildProductPath } from '../lib/product-slug';

interface HeroProps {
  book?: Book | null;
}

export default function Hero({ book }: HeroProps) {
  const t = useTranslations('homepage.hero');
  const [isImageLoading, setIsImageLoading] = useState(true);
  const productPath = book ? buildProductPath(book) : null;

  return (
    <section className="relative bg-gradient-to-br from-parchment to-parchment-dark overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className={`grid gap-8 md:gap-0 items-center ${book ? 'md:grid-cols-[3fr_2fr]' : ''}`}>
          {/* Content */}
          <div className="space-y-6">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display text-ink leading-tight">
              {t('title')}
              <span className="block text-burgundy">{t('bookstore')}</span>
            </h1>
            <p className="text-lg text-ink-light max-w-lg">
              {t('subtitle')}
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <LocalizedLink
                href="/catalog"
                className="btn-burgundy inline-flex items-center gap-2"
              >
                {t('cta')}
                <ArrowRight className="w-5 h-5" />
              </LocalizedLink>
            </div>
            <p className="text-base text-ink-muted">
              {t('since').split('{{year}}').map((part, i, arr) => (
                <span key={i}>
                  {part}
                  {i < arr.length - 1 && (
                    <span className="font-semibold text-gold">2014</span>
                  )}
                </span>
              ))}
            </p>
          </div>

          {/* Featured cover — proof object on every breakpoint */}
          {book && productPath && (
            <div className="relative md:h-[600px] md:-mr-4 lg:-mr-8">
              <div className="relative z-10 h-full flex flex-col items-center md:items-end justify-center gap-3">
                {isImageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center z-20">
                    <div className="w-12 h-12 md:w-16 md:h-16 relative">
                      <div className="absolute inset-0 rounded-full border-4 border-burgundy/20" />
                      <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-burgundy animate-spin" />
                    </div>
                  </div>
                )}
                <LocalizedLink href={productPath} className="relative flex h-[280px] md:h-[520px]">
                  <ProductImage
                    src={book.coverImage}
                    alt={book.title}
                    width={400}
                    height={600}
                    priority
                    onLoad={() => setIsImageLoading(false)}
                    className={`block h-full w-auto rounded-2xl shadow-2xl transform rotate-1 md:rotate-3 hover:rotate-0 transition-all duration-500 ${
                      isImageLoading ? 'opacity-0' : 'opacity-100'
                    }`}
                  />
                </LocalizedLink>
                <LocalizedLink
                  href={productPath}
                  className="max-w-[14rem] md:max-w-[16rem] text-center md:text-right font-display text-base md:text-lg font-semibold text-ink hover:text-burgundy transition-colors"
                >
                  {book.title}
                </LocalizedLink>
              </div>
              <div className="absolute top-10 right-10 w-32 h-32 bg-burgundy/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-10 left-10 w-40 h-40 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
