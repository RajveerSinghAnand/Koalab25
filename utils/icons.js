/**
 * Icon utility functions for KoaLab
 * Provides helper functions for using icons and pixel art assets
 */

/**
 * Get the path to an icon
 * @param {string} iconName - Name of the icon (e.g., 'home', 'calendar', 'study-guide')
 * @param {string} format - File format ('svg' or 'png'), defaults to 'svg'
 * @returns {string} Path to the icon
 */
export function getIcon(iconName, format = 'svg') {
  return `/icons/${iconName}.${format}`;
}

/**
 * Get the path to a pixel art asset
 * @param {string} assetName - Name of the pixel art asset (e.g., 'study-guide', 'extra-practice')
 * @param {string} format - File format, defaults to 'png'
 * @returns {string} Path to the pixel art asset
 */
export function getPixelArt(assetName, format = 'png') {
  return `/pixel-art/${assetName}.${format}`;
}

/**
 * Icon component props for Next.js Image
 * Use this to get consistent sizing and styling
 */
export const iconSizes = {
  small: { width: 24, height: 24 },
  medium: { width: 48, height: 48 },
  large: { width: 64, height: 64 },
  xlarge: { width: 196, height: 196 }, // For feature cards
};

