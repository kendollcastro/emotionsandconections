# Pulse BI - AI Agent Team

## Structure

```
agents/
├── devops.md        # CI/CD, Git workflows, deployments, infrastructure
├── qa.md            # Testing, quality assurance, bug tracking
├── frontend.md      # React, TypeScript, UI components, state management
├── backend.md       # Supabase, APIs, database, RLS, edge functions
├── ui-ux.md         # Design system, accessibility, UX patterns
└── cybersecurity.md # Security, auth, RLS policies, vulnerability scanning
```

## How to Use

Call any agent by name when starting a task:

```
"Acting as @devops, create a new branch and deploy to staging"
"Acting as @qa, write tests for the LocationsTab component"
"Acting as @frontend, refactor the DashboardPage to use real-time data"
"Acting as @backend, optimize the feedback query performance"
"Acting as @ui-ux, review the kiosk flow for accessibility"
"Acting as @cybersecurity, audit the RLS policies"
```

## Branch Naming Convention

```
<agent>/<type>/<description>

Examples:
devops/feature/github-actions-ci
qa/test/add-locations-tab-tests
frontend/fix/kiosk-emoji-colors
backend/optimize/feedback-query-performance
ui-ux/improve/dashboard-accessibility
cybersecurity/audit/rls-policies-review
```

## Commit Convention

```
<agent>(<scope>): <description>

Examples:
devops(ci): add GitHub Actions workflow for lint and typecheck
qa(test): add unit tests for LocationsTab delete functionality
frontend(kiosk): restore colored emoji faces with white eyes
backend(db): add comment column to feedback table
ui-ux(dashboard): improve contrast ratios for dark mode
cybersecurity(auth): add rate limiting to kiosk feedback submission
```

## Pull Request Template

```markdown
## Agent: @devops | @qa | @frontend | @backend | @ui-ux | @cybersecurity

### What
Brief description of the change.

### Why
Reason for the change.

### How
Technical approach.

### Testing
- [ ] Unit tests pass
- [ ] Lint passes
- [ ] TypeScript compiles
- [ ] Manual testing done

### Security
- [ ] No secrets exposed
- [ ] RLS policies reviewed
- [ ] Input validation added
```
