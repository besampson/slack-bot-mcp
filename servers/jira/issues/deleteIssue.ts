import { callJiraTool, createJiraClient } from '../../../src/jira-client.js';

export interface DeleteIssueResponse {
  success: boolean;
  issueKey: string;
}

/**
 * Delete a Jira issue
 * 
 * @example
 * const result = await deleteIssue('PROJ-123');
 */
export async function deleteIssue(
  issueKey: string
): Promise<DeleteIssueResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_delete_issue',
    { issueKey },
    client
  );
  return {
    success: true,
    issueKey,
  };
}

/**
 * Delete multiple issues
 */
export async function deleteIssues(
  issueKeys: string[]
): Promise<DeleteIssueResponse[]> {
  const client = createJiraClient();
  const promises = issueKeys.map((issueKey) =>
    callJiraTool<void>('jira_delete_issue', { issueKey }, client).then(() => ({
      success: true,
      issueKey,
    }))
  );
  return Promise.all(promises);
}
