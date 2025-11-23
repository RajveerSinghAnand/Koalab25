'use client';

import Image from 'next/image';
import { getIcon } from '@/utils/icons';

/**
 * Icon Component
 * 
 * A reusable component for displaying regular icons (SVG/PNG)
 * 
 * @param {string} name - Name of the icon file (without extension)
 * @param {number} width - Width in pixels
 * @param {number} height - Height in pixels
 * @param {string} alt - Alt text for accessibility
 * @param {string} className - Additional CSS classes
 * @param {string} format - File format: 'svg' or 'png'
 */
export default function Icon({ 
  name, 
  width = 24, 
  height = 24, 
  alt = '', 
  className = '',
  format = 'svg'
}) {
  return (
    <Image
      src={getIcon(name, format)}
      alt={alt || name}
      width={width}
      height={height}
      className={className}
      unoptimized={format === 'svg'} // SVGs with embedded images need unoptimized
    />
  );
}

