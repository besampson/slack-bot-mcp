# Jira MCP Server

MCP server integration for Jira with Personal Access Token (PAT) authentication.

## Features

### Issue Management
- **Create Issues**: Create bugs, tasks, stories, and other issue types
- **Read Issues**: Get issue details by key or search using JQL
- **Update Issues**: Modify issue fields like summary, description, priority, labels
- **Delete Issues**: Permanently delete issues
- **Transitions**: Move issues between statuses (Open → In Progress → Done)
- **Comments**: Add comments to issues
- **Assignments**: Assign issues to users

### Project Management
- **List Projects**: Get all accessible projects
- **Project Details**: Get detailed project information

### Search & Query
- **JQL Search**: Use Jira Query Language for advanced searches
- **Quick Filters**: Pre-built queries for common use cases
  - Issues by project
  - Issues by status
  - Issues by assignee
  - Open issues
  - Recently updated issues
  - Search by text
  - Filter by labels

## Authentication

This server uses **Personal Access Token (PAT)** authentication with Bearer tokens.

### Getting Your Jira Personal Access Token

1. Navigate to your Jira instance: `https://jiraent.cms.gov`
2. Click your profile icon in the top-right
3. Go to **Profile** → **Personal Access Tokens**
4. Click **Create token**
5. Give it a name and set an expiration (optional)
6. Copy the token (you won't see it again!)

### Configuration

Add these environment variables to your `.env` file:

```bash
JIRA_BASE_URL=https://jiraent.cms.gov
JIRA_TOKEN=your-personal-access-token-here
```

### Testing Authentication

You can test your authentication with:

```bash
curl -H "Authorization: Bearer <your-token>" \
  -X GET \
  "https://jiraent.cms.gov/rest/api/2/mypermissions?permissions=BROWSE_PROJECTS,EDIT_ISSUES" \
  -H "Accept: application/json"
```

## Usage Examples

### TypeScript/JavaScript

```typescript
import {
  createIssue,
  getIssue,
  updateIssue,
  closeIssue,
  searchIssues,
  getProjects,
} from './servers/jira/index.js';

// Create a new bug
const { issue } = await createIssue({
  project: 'PROJ',
  summary: 'Login page not responding',
  description: 'Users are unable to login when using Chrome browser',
  issuetype: 'Bug',
  priority: 'High',
  labels: ['frontend', 'urgent'],
});

console.log(`Created issue: ${issue.key}`);

// Get issue details
const { issue: details } = await getIssue({ issueKey: issue.key });
console.log(`Status: ${details.fields.status.name}`);

// Update the issue
await updateIssue(issue.key, {
  priority: 'Critical',
  labels: ['frontend', 'urgent', 'security'],
});

// Search for issues
const { issues } = await searchIssues({
  jql: 'project = PROJ AND status = "In Progress"',
  maxResults: 20,
});

console.log(`Found ${issues.length} in-progress issues`);

// Close the issue
await closeIssue(issue.key, 'Issue has been resolved and deployed');
```

### MCP Tools

The following tools are available through the MCP protocol:

#### jira_get_issue
Get a Jira issue by key.

```json
{
  "issueKey": "PROJ-123"
}
```

#### jira_create_issue
Create a new Jira issue.

```json
{
  "project": "PROJ",
  "summary": "Issue summary",
  "description": "Detailed description",
  "issuetype": "Bug",
  "priority": "High",
  "labels": ["label1", "label2"]
}
```

#### jira_update_issue
Update an existing issue.

```json
{
  "issueKey": "PROJ-123",
  "summary": "Updated summary",
  "priority": "Critical"
}
```

#### jira_delete_issue
Delete an issue.

```json
{
  "issueKey": "PROJ-123"
}
```

#### jira_get_transitions
Get available status transitions for an issue.

```json
{
  "issueKey": "PROJ-123"
}
```

#### jira_transition_issue
Move an issue to a new status.

```json
{
  "issueKey": "PROJ-123",
  "transitionId": "31",
  "comment": "Moving to done"
}
```

#### jira_search_issues
Search using JQL.

```json
{
  "jql": "project = PROJ AND status = Open",
  "maxResults": 50
}
```

#### jira_add_comment
Add a comment to an issue.

```json
{
  "issueKey": "PROJ-123",
  "comment": "This is a comment"
}
```

#### jira_get_projects
Get all accessible projects.

```json
{}
```

#### jira_assign_issue
Assign an issue to a user.

```json
{
  "issueKey": "PROJ-123",
  "accountId": "5b10a2844c20165700ede21g"
}
```

## Common Workflows

### Creating and Closing a Bug

```typescript
// 1. Create bug
const { issue } = await createBug(
  'PROJ',
  'Memory leak in dashboard',
  'Dashboard consumes increasing memory over time',
  'High'
);

// 2. Get available transitions
const { transitions } = await getTransitions(issue.key);
console.log('Available transitions:', transitions.map(t => t.name));

// 3. Start working on it
await startProgress(issue.key, 'Starting investigation');

// 4. Add updates
await addComment({
  issueKey: issue.key,
  comment: 'Found the issue in chart rendering component',
});

// 5. Close it
await closeIssue(issue.key, 'Fixed memory leak and deployed to production');
```

### Bulk Operations

```typescript
// Create multiple issues
const issues = await createIssues([
  {
    project: 'PROJ',
    summary: 'Fix login bug',
    issuetype: 'Bug',
  },
  {
    project: 'PROJ',
    summary: 'Update user documentation',
    issuetype: 'Task',
  },
  {
    project: 'PROJ',
    summary: 'Add dark mode',
    issuetype: 'Story',
  },
]);

// Update multiple issues
await updateIssues(
  ['PROJ-1', 'PROJ-2', 'PROJ-3'],
  { priority: 'High' }
);
```

### Advanced Search

```typescript
// Get high priority open issues
const { issues } = await searchIssues({
  jql: 'project = PROJ AND priority = High AND status != Done AND status != Closed ORDER BY created DESC',
  maxResults: 100,
});

// Get issues updated in last 7 days
const recent = await getRecentlyUpdatedIssues('PROJ', 7);

// Search by text
const searchResults = await searchIssuesByText('PROJ', 'authentication');

// Get issues with specific labels
const labeled = await getIssuesByLabels('PROJ', ['security', 'frontend']);
```

## JQL Query Examples

Jira Query Language (JQL) is powerful for finding exactly what you need:

```jql
// All open bugs in PROJ
project = PROJ AND issuetype = Bug AND status != Done

// High priority issues assigned to me
assignee = currentUser() AND priority = High

// Issues updated in the last 3 days
updated >= -3d

// Issues with specific label
labels = security

// Issues due this week
duedate >= startOfWeek() AND duedate <= endOfWeek()

// Recently created issues
created >= -7d ORDER BY created DESC

// Issues in sprint
sprint = "Sprint 23"

// Complex query
project = PROJ AND (priority = High OR priority = Critical) 
AND status IN ("To Do", "In Progress") 
AND assignee != EMPTY 
ORDER BY priority DESC, created ASC
```

## API Reference

See [src/jira-client.ts](../../src/jira-client.ts) for the complete API including:
- `JiraClient` class with all methods
- Type definitions for issues, projects, transitions
- Helper functions for common operations

## Error Handling

All functions throw descriptive errors:

```typescript
try {
  await createIssue({
    project: 'INVALID',
    summary: 'Test',
    issuetype: 'Bug',
  });
} catch (error) {
  console.error('Failed to create issue:', error.message);
  // Error: Jira API Error (400): Project 'INVALID' does not exist
}
```

## Troubleshooting

### "JIRA_BASE_URL environment variable is required"
Make sure you've set both `JIRA_BASE_URL` and `JIRA_TOKEN` in your `.env` file.

### "Jira API Error (401): Unauthorized"
Your token may be invalid or expired. Generate a new personal access token.

### "Jira API Error (403): Forbidden"
You don't have permission for this operation. Check your Jira permissions.

### "Jira API Error (404): Issue does not exist"
The issue key is invalid or you don't have access to view it.

### "No close transition found"
The issue's workflow doesn't have a standard "Close" or "Done" transition. Use `getTransitions()` to see available transitions and use `transitionIssueByName()` with the correct transition name.

## Security Notes

- Store your PAT securely in environment variables
- Never commit tokens to version control
- Use `.env` files and add them to `.gitignore`
- Tokens have the same permissions as your user account
- Consider setting token expiration dates
- Rotate tokens regularly for security

## Resources

- [Jira REST API Documentation](https://docs.atlassian.com/software/jira/docs/api/REST/latest/)
- [JQL Reference](https://support.atlassian.com/jira-software-cloud/docs/use-advanced-search-with-jira-query-language-jql/)
- [Personal Access Tokens](https://confluence.atlassian.com/enterprise/using-personal-access-tokens-1026032365.html)
