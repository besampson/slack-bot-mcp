# Jira MCP Server - Quick Start Guide

## Setup (5 minutes)

### 1. Get Your Jira Personal Access Token

1. Go to `https://jiraent.cms.gov`
2. Click your profile icon → **Profile** → **Personal Access Tokens**
3. Click **Create token**
4. Give it a name (e.g., "MCP Server")
5. Copy the token immediately (you won't see it again!)

### 2. Configure Environment

Add to your `.env` file:

```bash
JIRA_BASE_URL=https://jiraent.cms.gov
JIRA_TOKEN=your-personal-access-token-here
```

### 3. Build and Start

```bash
npm run build
npm start
```

You should see: `Jira integration enabled`

## Quick Test

Test your setup with this curl command:

```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
  -X GET \
  "https://jiraent.cms.gov/rest/api/2/mypermissions?permissions=BROWSE_PROJECTS,EDIT_ISSUES" \
  -H "Accept: application/json"
```

## Basic Usage

### Create an Issue

```typescript
import { createIssue } from './servers/jira/index.js';

const { issue } = await createIssue({
  project: 'PROJ',  // Your project key
  summary: 'Fix login bug',
  description: 'Users cannot login with SSO',
  issuetype: 'Bug',
  priority: 'High',
});

console.log(`Created: ${issue.key}`);
```

### Get Issue Details

```typescript
import { getIssue } from './servers/jira/index.js';

const { issue } = await getIssue({ issueKey: 'PROJ-123' });
console.log(issue.fields.summary);
console.log(issue.fields.status.name);
```

### Update an Issue

```typescript
import { updateIssue } from './servers/jira/index.js';

await updateIssue('PROJ-123', {
  priority: 'Critical',
  labels: ['urgent', 'security'],
});
```

### Close an Issue

```typescript
import { closeIssue } from './servers/jira/index.js';

await closeIssue('PROJ-123', 'Fixed and deployed');
```

### Search Issues

```typescript
import { searchIssues } from './servers/jira/index.js';

const { issues, total } = await searchIssues({
  jql: 'project = PROJ AND status = "In Progress"',
  maxResults: 50,
});

console.log(`Found ${total} issues`);
```

## MCP Tools

When using through MCP protocol, these tools are available:

- `jira_get_issue` - Get issue by key
- `jira_create_issue` - Create new issue
- `jira_update_issue` - Update issue fields
- `jira_delete_issue` - Delete issue
- `jira_get_transitions` - Get available status transitions
- `jira_transition_issue` - Change issue status
- `jira_search_issues` - Search with JQL
- `jira_add_comment` - Add comment to issue
- `jira_get_projects` - List all projects
- `jira_assign_issue` - Assign to user

## Common Workflows

### Complete Bug Workflow

```typescript
// 1. Create
const { issue } = await createBug('PROJ', 'Memory leak', 'Dashboard memory leak');

// 2. Start work
await startProgress(issue.key, 'Starting investigation');

// 3. Add update
await addComment({ issueKey: issue.key, comment: 'Found root cause' });

// 4. Close
await closeIssue(issue.key, 'Fixed and tested');
```

### Find and Update Multiple Issues

```typescript
// Search for issues
const { issues } = await searchIssues({
  jql: 'project = PROJ AND labels = "needs-review"',
});

// Update them all
await updateIssues(
  issues.map(i => i.key),
  { priority: 'High' }
);
```

## Useful JQL Queries

```jql
# My open issues
assignee = currentUser() AND status != Done

# High priority bugs
project = PROJ AND issuetype = Bug AND priority = High

# Updated this week
updated >= startOfWeek()

# Issues with no assignee
assignee is EMPTY

# Multiple projects
project in (PROJ1, PROJ2) AND status = "In Progress"
```

## Troubleshooting

**"Jira not configured"**
- Check `.env` has `JIRA_BASE_URL` and `JIRA_TOKEN`
- Restart the server after adding env vars

**"401 Unauthorized"**
- Token is invalid or expired
- Generate a new token

**"No close transition found"**
- Use `getTransitions()` to see available transitions
- Use `transitionIssueByName()` with the correct name

## Next Steps

- Read full documentation: `servers/jira/README.md`
- Explore all tools: `servers/jira/index.ts`
- Check API reference: `src/jira-client.ts`

## Support

For issues or questions about:
- Jira API: https://docs.atlassian.com/software/jira/docs/api/REST/latest/
- JQL Syntax: https://support.atlassian.com/jira-software-cloud/docs/use-advanced-search-with-jira-query-language-jql/
