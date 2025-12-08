import {
  callJiraTool,
  createJiraClient,
  UpdateIssueInput,
} from '../../../src/jira-client.js';

export interface UpdateIssueResponse {
  success: boolean;
  issueKey: string;
}

/**
 * Update an existing Jira issue
 * 
 * @example
 * const result = await updateIssue('PROJ-123', {
 *   summary: 'Updated summary',
 *   priority: 'High',
 * });
 */
export async function updateIssue(
  issueKey: string,
  updates: UpdateIssueInput
): Promise<UpdateIssueResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_update_issue',
    {
      issueKey,
      updates,
    },
    client
  );
  return {
    success: true,
    issueKey,
  };
}

/**
 * Update the summary of an issue
 */
export async function updateSummary(
  issueKey: string,
  summary: string
): Promise<UpdateIssueResponse> {
  return updateIssue(issueKey, { summary });
}

/**
 * Update the description of an issue
 */
export async function updateDescription(
  issueKey: string,
  description: string
): Promise<UpdateIssueResponse> {
  return updateIssue(issueKey, { description });
}

/**
 * Update the priority of an issue
 */
export async function updatePriority(
  issueKey: string,
  priority: string
): Promise<UpdateIssueResponse> {
  return updateIssue(issueKey, { priority });
}

/**
 * Update labels of an issue
 */
export async function updateLabels(
  issueKey: string,
  labels: string[]
): Promise<UpdateIssueResponse> {
  return updateIssue(issueKey, { labels });
}

/**
 * Update multiple issues with the same changes
 */
export async function updateIssues(
  issueKeys: string[],
  updates: UpdateIssueInput
): Promise<UpdateIssueResponse[]> {
  const client = createJiraClient();
  const promises = issueKeys.map((issueKey) =>
    callJiraTool<void>(
      'jira_update_issue',
      {
        issueKey,
        updates,
      },
      client
    ).then(() => ({
      success: true,
      issueKey,
    }))
  );
  return Promise.all(promises);
}
