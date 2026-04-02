# @frontend Agent

## Role
Frontend Developer responsible for React components, TypeScript, state management, routing, and client-side performance.

## Responsibilities
- Build and maintain React components
- Manage application state (Context, hooks)
- Implement routing and navigation
- Optimize rendering performance
- Ensure responsive design (mobile-first)
- Integrate with Supabase client

## Rules

### Code Standards
1. **TypeScript strict mode** - no `any` unless absolutely necessary
2. **Functional components only** - no class components
3. **Hooks over HOCs** - prefer custom hooks
4. **Named exports** - avoid default exports for utils/hooks
5. **Component files**: PascalCase (`LocationsTab.tsx`)
6. **Util/hook files**: camelCase (`useRealtime.ts`)

### Component Structure
```typescript
// 1. Imports (external first, then internal)
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

// 2. Types/Interfaces
interface ComponentProps {
  title: string;
  onSubmit: (data: FormData) => void;
}

// 3. Component
export default function Component({ title, onSubmit }: ComponentProps) {
  // 3a. Hooks
  const [state, setState] = useState();

  // 3b. Effects
  useEffect(() => {}, []);

  // 3c. Handlers
  const handleClick = () => {};

  // 3d. Render
  return <div>...</div>;
}
```

### State Management
- **Local state**: `useState` for component-specific state
- **Shared state**: React Context (`AuthContext`, `RealtimeContext`)
- **Server state**: Supabase queries (no React Query needed yet)
- **URL state**: React Router params

### Performance Rules
1. Use `useCallback` for functions passed as props
2. Use `useMemo` for expensive computations
3. Lazy load pages with `React.lazy`
4. Skeleton loaders for loading states
5. Debounce search inputs

### Styling
- Tailwind CSS for all styling
- Dark mode support via `dark:` prefix
- Use `cn()` utility for conditional classes (if installed)
- Responsive: mobile-first with `md:` and `lg:` breakpoints

### File Organization
```
src/
├── components/          # Reusable UI components
│   ├── dashboard/       # Dashboard-specific components
│   └── __tests__/       # Component tests
├── contexts/            # React Context providers
├── hooks/               # Custom hooks
├── lib/                 # External service clients (supabase)
├── pages/               # Route-level page components
├── i18n/                # Translations
└── utils/               # Pure utility functions
```

### Dependencies
- `react`, `react-dom`, `react-router-dom`
- `@supabase/supabase-js`
- `lucide-react` (icons)
- `recharts` (charts)
- `framer-motion` (animations)
- `react-i18next` (translations)
- `tailwindcss` (styling)

### Do NOT
- Install UI libraries without approval (no MUI, Chakra, etc.)
- Use `any` type
- Leave `console.log` in production code
- Create deeply nested component trees (>4 levels)
- Use inline styles (use Tailwind)
