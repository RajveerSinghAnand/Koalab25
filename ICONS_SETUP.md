# Icons and Pixel Art Setup Guide

This guide explains how to add and use custom icons and pixel art in the KoaLab project.

## Directory Structure

```
public/
├── icons/          # All regular icons (SVG/PNG)
└── pixel-art/      # All pixel art assets (PNG)
```

## Adding Your Assets

### Step 1: Place Your Files

1. **Regular Icons**: Place in `public/icons/`

   - `home.svg` or `home.png`
   - `calendar.svg` or `calendar.png`
   - `assignments.svg` or `assignments.png`
   - `collaborate.svg` or `collaborate.png`
   - `add-event.svg`
   - `refresh.svg`
   - `edit.svg`
   - `meeting.svg`
   - `assignment.svg`
   - `file.svg`
   - `claude-logo.svg`
   - `koala-logo.svg`

2. **Pixel Art Assets**: Place in `public/pixel-art/`
   - `study-guide.png`
   - `extra-practice.png`
   - `study-planner.png`
   - Any other pixel art illustrations

### Step 2: Use in Components

#### Option 1: Using Helper Components (Recommended)

```jsx
import PixelArtIcon from '@/components/PixelArtIcon';
import Icon from '@/components/Icon';

// Pixel art icon
<PixelArtIcon
  name="study-guide"  // matches study-guide.png in public/pixel-art/
  width={196}
  height={196}
  alt="Study Guide"
/>

// Regular icon
<Icon
  name="home"  // matches home.svg in public/icons/
  width={24}
  height={24}
  format="svg"
/>
```

#### Option 2: Using Utility Functions

```jsx
import Image from 'next/image';
import { getPixelArt, getIcon } from '@/utils/icons';

// Pixel art
<Image
  src={getPixelArt('study-guide')}
  alt="Study Guide"
  width={196}
  height={196}
  className="pixel-art"
/>

// Regular icon
<Image
  src={getIcon('home', 'svg')}
  alt="Home"
  width={24}
  height={24}
/>
```

#### Option 3: Direct Path (Simple cases)

```jsx
import Image from 'next/image';

// Pixel art
<Image
  src="/pixel-art/study-guide.png"
  alt="Study Guide"
  width={196}
  height={196}
  className="pixel-art"
/>

// Regular icon
<Image
  src="/icons/home.svg"
  alt="Home"
  width={24}
  height={24}
/>
```

## File Naming Conventions

- Use **kebab-case**: `study-guide.png`, `add-event.svg`
- Be **descriptive**: `calendar-icon.svg` not `icon1.svg`
- Include **size** if multiple sizes: `home-24px.svg`, `home-48px.svg`

## Format Recommendations

- **Pixel Art**: PNG format (preserves pixel-perfect rendering)
- **Regular Icons**: SVG format (scalable, smaller file size)
- **Complex Icons**: PNG format if SVG is too complex

## CSS for Pixel Art

The `pixel-art` class is already added to `globals.css` and prevents blurring:

```css
.pixel-art {
  image-rendering: pixelated;
  image-rendering: -moz-crisp-edges;
  image-rendering: crisp-edges;
}
```

## Example: Updating FeatureCards Component

Here's how you would update the FeatureCards component to use pixel art:

```jsx
"use client";

import PixelArtIcon from "@/components/PixelArtIcon";

export default function FeatureCards({ onCardClick }) {
  const cards = [
    {
      id: "studyGuide",
      title: "Study Guide",
      iconName: "study-guide",
      bgColor: "#D5DAE8",
      borderColor: "#8E9ACB",
    },
    {
      id: "extraPractice",
      title: "Extra Practice",
      iconName: "extra-practice",
      bgColor: "#D5DAE8",
      borderColor: "#8E9ACB",
    },
    {
      id: "studyPlanner",
      title: "Study Planner",
      iconName: "study-planner",
      bgColor: "#D5DAE8",
      borderColor: "#736EAE",
    },
  ];

  return (
    <div className="flex gap-6 mb-6">
      {cards.map((card) => (
        <button
          key={card.id}
          onClick={() => onCardClick(card.id)}
          className={`w-[196px] h-[196px] bg-white shadow-[0px_4px_4px_rgba(0,0,0,0.25)] rounded-[20px] border flex flex-col items-center justify-center p-4 hover:shadow-lg transition-shadow cursor-pointer`}
          style={{ borderColor: card.borderColor }}
        >
          <PixelArtIcon
            name={card.iconName}
            width={120}
            height={120}
            alt={card.title}
            className="mb-2"
          />
          <h3
            className="text-lg font-bold text-[#736EAE]"
            style={{ fontFamily: "var(--font-inter), sans-serif" }}
          >
            {card.title}
          </h3>
        </button>
      ))}
    </div>
  );
}
```

## Checklist

Before implementing, make sure you have:

- [ ] Created the directory structure (`public/icons/` and `public/pixel-art/`)
- [ ] Added your pixel art files to `public/pixel-art/`
- [ ] Added your regular icons to `public/icons/`
- [ ] Named files using kebab-case
- [ ] Tested icons at different sizes
- [ ] Updated components to use the new icons

## Quick Reference

- **Regular icons**: `public/icons/` → Use `<Icon>` component or `getIcon()` function
- **Pixel art**: `public/pixel-art/` → Use `<PixelArtIcon>` component or `getPixelArt()` function
- **Direct paths**: `/icons/filename.svg` or `/pixel-art/filename.png`
