# Icons Directory

This directory contains all regular icons (SVG/PNG) for the KoaLab application.

## Usage

### In React Components

#### Using Next.js Image Component (Recommended)

```jsx
import Image from 'next/image';

<Image 
  src="/icons/home.svg" 
  alt="Home" 
  width={24} 
  height={24}
/>
```

#### Using Icon Component

```jsx
import Icon from '@/components/Icon';

<Icon 
  name="home" 
  width={24} 
  height={24}
  format="svg"
/>
```

#### Using Utility Function

```jsx
import Image from 'next/image';
import { getIcon } from '@/utils/icons';

<Image 
  src={getIcon('home', 'svg')}
  alt="Home"
  width={24}
  height={24}
/>
```

## File Naming

- Use kebab-case: `study-guide.svg`, `add-event.png`
- Be descriptive: `calendar-icon.svg` not `icon1.svg`

## Supported Formats

- **SVG**: Best for scalable icons (recommended)
- **PNG**: Good for complex icons or when SVG isn't available

## Common Icons Needed

- `home.svg` - Home/Overview icon
- `calendar.svg` - Calendar icon
- `assignments.svg` - Assignments icon
- `collaborate.svg` - Collaboration/Groups icon
- `add-event.svg` - Add event button
- `refresh.svg` - Refresh button
- `edit.svg` - Edit button
- `meeting.svg` - Meeting icon
- `assignment.svg` - Assignment icon
- `file.svg` - File icon
- `claude-logo.svg` - Claude AI logo
- `koala-logo.svg` - KoaLab koala logo
