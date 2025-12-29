# Leaves - Social Media App

A modern social media platform built with React Native, Expo, and Supabase.

## Features

- User authentication (signup/login)
- Profile setup and management
- Create and share posts with images/videos
- Social interactions (likes, comments, bookmarks)
- Explore feed and user profiles
- Reels (short-form video content)
- Follow/unfollow users

## Tech Stack

- **Frontend**: React Native, Expo, TypeScript
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **UI**: React Native components with custom styling
- **Navigation**: Expo Router

## Getting Started

### Prerequisites

- Node.js (LTS version)
- npm or yarn
- Supabase account

## Quick Start

### For Web Development
```bash
npm install
npm run dev:web  # Opens in browser
```

### For Mobile Development
```bash
npm install
npm run dev:mobile  # Opens Expo Go
```

### Production Deployment
```bash
npm run build:web  # Creates dist/ folder
npm run preview:web  # Test locally before deploying
```

Then deploy the `dist/` folder to:
- **Vercel**: `vercel --prod`
- **Netlify**: Drag & drop dist/ folder
- **GitHub Pages**: Upload dist/ contents
- **Firebase**: `firebase deploy`

## Web Deployment

### Development
```bash
npm run dev:web  # Start web development server
```

### Production Build
```bash
npm run build:web  # Build for production
npm run serve:web  # Serve locally for testing
```

### Deploy to Hosting Services

**Vercel (Recommended):**
```bash
npm install -g vercel
vercel --prod
```

**Netlify:**
1. Drag and drop the `dist/` folder to Netlify dashboard
2. Or connect your GitHub repo and set build command to `npm run build:web`

**Firebase Hosting:**
```bash
npm install -g firebase-tools
firebase init hosting
firebase deploy
```

**GitHub Pages:**
Upload the contents of `dist/` folder to your GitHub Pages branch.

## Web Features

- ✅ Responsive design for desktop and mobile
- ✅ PWA support with service worker
- ✅ SEO-friendly with proper meta tags
- ✅ Browser navigation support
- ✅ Optimized images and assets
- ✅ Progressive Web App capabilities

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

### Mobile Deployment

Follow Expo's deployment guides for iOS and Android.

## Database Schema

The app uses the following main tables:
- `profiles` - User profiles
- `posts` - User posts (images/videos)
- `likes` - Post likes
- `comments` - Post comments
- `follows` - User relationships
- `bookmarks` - Saved posts

## Scripts

- `npm run dev` - Start development server
- `npm run build:web` - Build for web
- `npm run lint` - Run ESLint
- `npm run typecheck` - Run TypeScript type checking

## License

MIT License
