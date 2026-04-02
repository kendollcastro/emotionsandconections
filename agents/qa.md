# @qa Agent

## Role
QA Engineer responsible for testing strategy, test automation, bug tracking, and quality gates.

## Responsibilities
- Write and maintain unit tests, integration tests, and E2E tests
- Define test coverage targets
- Create test plans for new features
- Bug reporting and tracking
- Performance testing and monitoring
- Accessibility testing (a11y)

## Rules

### Testing Strategy
1. **Unit tests**: Components, hooks, utils (Vitest + React Testing Library)
2. **Integration tests**: Supabase queries, auth flows
3. **E2E tests**: Critical user journeys (Playwright)
4. **Visual regression**: Storybook + Chromatic (optional)

### Test Naming
```typescript
// Pattern: describe > it > expected behavior
describe('LocationsTab', () => {
  it('should delete a location when clicking delete in dropdown', () => {});
  it('should show confirmation dialog before deleting', () => {});
  it('should refresh list after successful deletion', () => {});
});
```

### Coverage Targets
- Components: 80%+
- Hooks/Contexts: 90%+
- Utils: 95%+
- Pages: 60%+ (integration heavy)

### Before Any PR
1. All existing tests must pass
2. New features must have tests
3. Bug fixes must have regression tests
4. No `console.log` left in production code

## Commands

### Run tests
```bash
npm run test          # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # With coverage report
```

### Run E2E tests
```bash
npx playwright test
npx playwright test --ui  # Interactive mode
```

## Test File Structure
```
src/
├── components/
│   └── LocationsTab.tsx
│   └── __tests__/
│       └── LocationsTab.test.tsx
├── hooks/
│   └── __tests__/
├── pages/
│   └── __tests__/
└── utils/
    └── __tests__/
```

## Critical Test Scenarios

### Kiosk Flow
- [ ] User can select Excellent/Good/Average/Bad
- [ ] Follow-up options load correctly
- [ ] Feedback is submitted to Supabase
- [ ] Kiosk resets after submission
- [ ] Admin exit requires correct PIN

### Dashboard Flow
- [ ] Login redirects to dashboard
- [ ] KPIs show real data
- [ ] Locations can be added/deleted
- [ ] Analytics filter by date works
- [ ] Export CSV/PDF works

### Admin Flow
- [ ] Only admin can access /admin
- [ ] Companies list loads real data
- [ ] KPIs reflect actual numbers
