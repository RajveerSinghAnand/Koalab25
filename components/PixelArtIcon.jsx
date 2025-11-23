'use client';

import Image from 'next/image';
import { getPixelArt } from '@/utils/icons';

/**
 * PixelArtIcon Component
 * 
 * A reusable component for displaying pixel art icons with proper rendering
 * 
 * @param {string} name - Name of the icon file (without extension)
 * @param {number} width - Width in pixels
 * @param {number} height - Height in pixels
 * @param {string} alt - Alt text for accessibility
 * @param {string} className - Additional CSS classes
 * @param {string} format - File format, defaults to 'png'
 */
export default function PixelArtIcon({ 
  name, 
  width = 64, 
  height = 64, 
  alt = '', 
  className = '',
  format = 'png'
}) {
  return (
    <Image
      src={getPixelArt(name, format)}
      alt={alt || name}
      width={width}
      height={height}
      className={`pixel-art ${className}`}
      unoptimized // Pixel art should not be optimized by Next.js
    />
  );
}

