import {
  FallbackAggregateSource,
  MemoryStorage,
  PreloadSupplier,
} from '@piplup/libaddressinput';

/**
 * Shared address-metadata supplier for checkout.
 * Bundled FallbackAggregateSource avoids hard failures when Chromium CDN is slow/blocked.
 */
export const addressSupplier = new PreloadSupplier(
  new FallbackAggregateSource(),
  new MemoryStorage()
);
