import { callJiraTool, createJiraClient, JiraIssue } from '../../../src/jira-client.js';

export interface GetIssueInput {
  issueKey: string;
}

export interface GetIssueResponse {
  issue: JiraIssue;
}

/**
 * Get a Jira issue by key
 * 
 * @example
 * const issue = await getIssue({ issueKey: 'PROJ-123' });
 */
export async function getIssue(
  input: GetIssueInput
): Promise<GetIssueResponse> {
  const client = createJiraClient();
  const issue = await callJiraTool<JiraIssue>(
    'jira_get_issue',
    { issueKey: input.issueKey },
    client
  );
  return { issue };
}

/**
 * Get multiple issues by keys
 */
export async function getIssues(issueKeys: string[]): Promise<JiraIssue[]> {
  const client = createJiraClient();
  const promises = issueKeys.map((key) =>
    callJiraTool<JiraIssue>('jira_get_issue', { issueKey: key }, client)
  );
  return Promise.all(promises);
}

/**
 * Check if an issue exists
 */
export async function issueExists(issueKey: string): Promise<boolean> {
  try {
    await getIssue({ issueKey });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get issue summary (key and summary only)
 */
export async function getIssueSummary(
  issueKey: string
): Promise<{ key: string; summary: string; status: string }> {
  const { issue } = await getIssue({ issueKey });
  return {
    key: issue.key,
    summary: issue.fields.summary,
    status: issue.fields.status.name,
  };
}
