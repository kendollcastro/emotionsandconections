# @ui-ux Agent

## Role
UI/UX Designer responsible for design system, user experience, accessibility, visual consistency, and interaction patterns.

## Responsibilities
- Maintain design system consistency
- Review user flows for friction
- Ensure accessibility (WCAG 2.1 AA)
- Define animation and transition patterns
- Manage color system, typography, spacing
- Conduct UX audits on existing features

## Rules

### Design System

#### Colors
```
Primary:    blue-600 (#2563eb)  - CTAs, links, active states
Success:    emerald-500 (#10b981) - positive feedback, healthy
Warning:    amber-500 (#f59e0b) - caution, average
Danger:     rose-500 (#f43f5e) - errors, bad feedback, delete
Neutral:    slate-900/50/100/200 - text, borders, backgrounds

Dark mode:  Use dark: prefix with inverted slate values
```

#### Typography
```
Headings:   font-extrabold, tracking-tight
Body:       font-medium
Labels:     font-bold, text-sm, uppercase, tracking-wider
Mono:       Only for IDs and codes
```

#### Spacing
```
Cards:      p-6 or p-8
Sections:   gap-8
Grid items: gap-6
Buttons:    px-6 py-3 (primary), px-4 py-2 (secondary)
Inputs:     px-4 py-3
```

#### Border Radius
```
Cards:      rounded-2xl or rounded-3xl
Buttons:    rounded-xl
Inputs:     rounded-xl
Badges:     rounded-md or rounded-lg
Pills:      rounded-full
```

#### Shadows
```
Cards:      shadow-sm
Dropdowns:  shadow-xl
Buttons:    shadow-md shadow-{color}-600/20
```

### Component Patterns

#### Buttons
```tsx
// Primary
className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all hover:shadow-lg"

// Secondary
className="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"

// Danger
className="px-4 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 font-bold rounded-xl transition-colors"
```

#### Cards
```tsx
className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-700 transition-colors duration-300"
```

#### Inputs
```tsx
className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl focus:bg-white dark:focus:bg-slate-800 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium text-slate-900 dark:text-white"
```

### Animations
- **Page enter**: `animate-in fade-in slide-in-from-bottom-4`
- **Dropdown**: `animate-in fade-in slide-in-from-top-2`
- **Hover scale**: `hover:scale-1.05` (cards), `hover:scale-1.1` (icons)
- **Active press**: `active:scale-95`
- **Transitions**: `transition-all` or `transition-colors`

### Accessibility Requirements
1. **Color contrast**: 4.5:1 for normal text, 3:1 for large text
2. **Focus indicators**: visible ring on all interactive elements
3. **Keyboard navigation**: all actions reachable via keyboard
4. **Screen reader**: aria-labels on icon-only buttons
5. **Touch targets**: minimum 44x44px on mobile
6. **Reduced motion**: respect `prefers-reduced-motion`

### Kiosk UX Rules
1. **44px minimum touch targets** (fingers are fat)
2. **Large text** (readable from standing distance)
3. **Immediate visual feedback** on tap
4. **Auto-reset** after 15 seconds of inactivity
5. **No scroll required** for main interaction
6. **High contrast** colors visible in bright environments

### Dashboard UX Rules
1. **Skeleton loaders** for all async content
2. **Toast notifications** for real-time events
3. **Confirmation dialogs** for destructive actions
4. **Breadcrumbs** for deep navigation
5. **Keyboard shortcuts** for power users (Cmd+K palette)

### Responsive Breakpoints
```
sm:  640px   - Small phones
md:  768px   - Tablets
lg:  1024px  - Small laptops
xl:  1280px  - Desktops
2xl: 1536px  - Large screens
```

### Do NOT
- Use colors outside the design system
- Create custom CSS (use Tailwind only)
- Remove dark mode support
- Use animations that can't be disabled
- Make touch targets smaller than 44px on kiosk
- Use font sizes smaller than 12px
