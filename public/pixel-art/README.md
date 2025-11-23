# Pixel Art Directory

This directory contains all pixel art assets for the KoaLab application.

## Usage

### In React Components

#### Using Next.js Image Component (Recommended)

```jsx
import Image from 'next/image';

<Image 
  src="/pixel-art/study-guide.png" 
  alt="Study Guide" 
  width={196} 
  height={196}
  className="pixel-art"
/>
```

#### Using PixelArtIcon Component

```jsx
import PixelArtIcon from '@/components/PixelArtIcon';

<PixelArtIcon 
  name="study-guide" 
  width={196} 
  height={196}
  alt="Study Guide"
/>
```

#### Using Utility Function

```jsx
import Image from 'next/image';
import { getPixelArt } from '@/utils/icons';

<Image 
  src={getPixelArt('study-guide')}
  alt="Study Guide"
  width={196}
  height={196}
  className="pixel-art"
/>
```

## File Naming

- Use kebab-case: `study-guide.png`, `extra-practice.png`
- Be descriptive: `study-planner-icon.png` not `icon1.png`

## Format

- **PNG**: Recommended format for pixel art (preserves pixel-perfect rendering)

## Pixel Art Rendering

The `pixel-art` CSS class prevents blurring when scaling:

```css
.pixel-art {
  image-rendering: pixelated;
  image-rendering: -moz-crisp-edges;
  image-rendering: crisp-edges;
}
```

## Common Pixel Art Assets Needed

- `study-guide.png` - Study Guide feature card icon
- `extra-practice.png` - Extra Practice feature card icon
- `study-planner.png` - Study Planner feature card icon
- Any other pixel art illustrations or decorative elements
