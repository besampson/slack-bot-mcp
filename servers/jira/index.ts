/**
 * Jira MCP Server Tools
 * 
 * This module exports all available Jira tools for use in code execution environments.
 * Tools are organized by category for easy discovery and navigation.
 */

// Issue operations
export * from './issues/getIssue.js';
export * from './issues/createIssue.js';
export * from './issues/updateIssue.js';
export * from './issues/deleteIssue.js';
export * from './issues/transitionIssue.js';
export * from './issues/commentAndAssign.js';

// Project operations
export * from './projects/getProjects.js';

// Search operations
export * from './search/searchIssues.js';

// Re-export common types and utilities
export type {
  JiraIssue,
  JiraProject,
  JiraTransition,
  CreateIssueInput,
  UpdateIssueInput,
} from '../../src/jira-client.js';

export { createJiraClient } from '../../src/jira-client.js';

/**
 * Quick reference for available tools:
 * 
 * Issues:
 * - getIssue(input): Get an issue by key
 * - getIssues(keys): Get multiple issues
 * - issueExists(key): Check if issue exists
 * - getIssueSummary(key): Get issue key, summary, and status
 * 
 * Create Issues:
 * - createIssue(input): Create a new issue
 * - createIssues(inputs): Create multiple issues
 * - createBug(project, summary, description, priority): Create a bug
 * - createTask(project, summary, description, priority): Create a task
 * - createStory(project, summary, description, priority): Create a story
 * 
 * Update Issues:
 * - updateIssue(key, updates): Update an issue
 * - updateSummary(key, summary): Update issue summary
 * - updateDescription(key, description): Update issue description
 * - updatePriority(key, priority): Update issue priority
 * - updateLabels(key, labels): Update issue labels
 * - updateIssues(keys, updates): Update multiple issues
 * 
 * Delete Issues:
 * - deleteIssue(key): Delete an issue
 * - deleteIssues(keys): Delete multiple issues
 * 
 * Transitions:
 * - getTransitions(key): Get available transitions for an issue
 * - transitionIssue(input): Transition an issue to a new status
 * - closeIssue(key, comment): Close an issue
 * - reopenIssue(key, comment): Reopen an issue
 * - startProgress(key, comment): Start progress on an issue
 * - transitionIssueByName(key, transitionName, comment): Transition by name
 * 
 * Comments and Assignments:
 * - addComment(input): Add a comment to an issue
 * - assignIssue(input): Assign an issue to a user
 * - unassignIssue(key): Unassign an issue
 * 
 * Projects:
 * - getProjects(): Get all projects
 * - getProject(key): Get a project by key
 * - findProjectByName(name): Find a project by name
 * - getProjectKeys(): Get all project keys
 * 
 * Search:
 * - searchIssues(input): Search using JQL
 * - getIssuesByProject(projectKey, maxResults): Get issues by project
 * - getIssuesByStatus(projectKey, status, maxResults): Get issues by status
 * - getIssuesByAssignee(accountId, maxResults): Get issues by assignee
 * - getMyIssues(maxResults): Get issues created by current user
 * - getOpenIssues(projectKey, maxResults): Get open issues
 * - getIssuesByPriority(projectKey, priority, maxResults): Get issues by priority
 * - getRecentlyUpdatedIssues(projectKey, days, maxResults): Get recently updated issues
 * - searchIssuesByText(projectKey, text, maxResults): Search by text
 * - getIssuesByLabels(projectKey, labels, maxResults): Get issues with labels
 * 
 * Environment Variables Required:
 * - JIRA_BASE_URL: Your Jira instance URL (e.g., https://jiraent.cms.gov)
 * - JIRA_TOKEN: Your Jira Personal Access Token
 * 
 * Authentication:
 * This server uses Bearer token authentication with Jira Personal Access Tokens (PAT).
 * 
 * Example usage:
 * 
 * ```typescript
 * import { createIssue, getIssue, closeIssue } from './servers/jira/index.js';
 * 
 * // Create a new bug
 * const { issue } = await createIssue({
 *   project: 'PROJ',
 *   summary: 'Login page not working',
 *   description: 'Users cannot login when...',
 *   issuetype: 'Bug',
 *   priority: 'High',
 * });
 * 
 * console.log(`Created issue: ${issue.key}`);
 * 
 * // Get issue details
 * const { issue: details } = await getIssue({ issueKey: issue.key });
 * 
 * // Close the issue
 * await closeIssue(issue.key, 'Issue has been resolved');
 * ```
 */
