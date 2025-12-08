import {
  callJiraTool,
  createJiraClient,
  JiraIssue,
} from '../../../src/jira-client.js';

export interface SearchIssuesInput {
  jql: string;
  maxResults?: number;
}

export interface SearchIssuesResponse {
  issues: JiraIssue[];
  total: number;
}

/**
 * Search for issues using JQL (Jira Query Language)
 * 
 * @example
 * const result = await searchIssues({
 *   jql: 'project = PROJ AND status = "In Progress"',
 *   maxResults: 50,
 * });
 */
export async function searchIssues(
  input: SearchIssuesInput
): Promise<SearchIssuesResponse> {
  const client = createJiraClient();
  return callJiraTool<SearchIssuesResponse>(
    'jira_search_issues',
    {
      jql: input.jql,
      maxResults: input.maxResults || 50,
    },
    client
  );
}

/**
 * Get issues by project
 */
export async function getIssuesByProject(
  projectKey: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get issues by status
 */
export async function getIssuesByStatus(
  projectKey: string,
  status: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} AND status = "${status}" ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get issues assigned to a user
 */
export async function getIssuesByAssignee(
  accountId: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `assignee = "${accountId}" ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get issues created by current user
 */
export async function getMyIssues(
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `reporter = currentUser() ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get open issues
 */
export async function getOpenIssues(
  projectKey: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} AND status != "Done" AND status != "Closed" ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get issues by priority
 */
export async function getIssuesByPriority(
  projectKey: string,
  priority: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} AND priority = "${priority}" ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get recently updated issues
 */
export async function getRecentlyUpdatedIssues(
  projectKey: string,
  days: number = 7,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} AND updated >= -${days}d ORDER BY updated DESC`,
    maxResults,
  });
}

/**
 * Search issues by text in summary or description
 */
export async function searchIssuesByText(
  projectKey: string,
  text: string,
  maxResults?: number
): Promise<SearchIssuesResponse> {
  return searchIssues({
    jql: `project = ${projectKey} AND (summary ~ "${text}" OR description ~ "${text}") ORDER BY created DESC`,
    maxResults,
  });
}

/**
 * Get issues with specific labels
 */
export async function getIssuesByLabels(
  projectKey: string,
  labels: string[],
  maxResults?: number
): Promise<SearchIssuesResponse> {
  const labelQuery = labels.map((label) => `labels = "${label}"`).join(' AND ');
  return searchIssues({
    jql: `project = ${projectKey} AND ${labelQuery} ORDER BY created DESC`,
    maxResults,
  });
}
