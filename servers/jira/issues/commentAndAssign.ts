import { callJiraTool, createJiraClient } from '../../../src/jira-client.js';

export interface AddCommentInput {
  issueKey: string;
  comment: string;
}

export interface AddCommentResponse {
  success: boolean;
  issueKey: string;
}

export interface AssignIssueInput {
  issueKey: string;
  accountId: string;
}

export interface AssignIssueResponse {
  success: boolean;
  issueKey: string;
}

/**
 * Add a comment to a Jira issue
 * 
 * @example
 * await addComment({
 *   issueKey: 'PROJ-123',
 *   comment: 'This is a comment',
 * });
 */
export async function addComment(
  input: AddCommentInput
): Promise<AddCommentResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_add_comment',
    {
      issueKey: input.issueKey,
      comment: input.comment,
    },
    client
  );
  return {
    success: true,
    issueKey: input.issueKey,
  };
}

/**
 * Assign an issue to a user
 * 
 * @example
 * await assignIssue({
 *   issueKey: 'PROJ-123',
 *   accountId: '5b10a2844c20165700ede21g',
 * });
 */
export async function assignIssue(
  input: AssignIssueInput
): Promise<AssignIssueResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_assign_issue',
    {
      issueKey: input.issueKey,
      accountId: input.accountId,
    },
    client
  );
  return {
    success: true,
    issueKey: input.issueKey,
  };
}

/**
 * Unassign an issue (assign to null)
 */
export async function unassignIssue(
  issueKey: string
): Promise<AssignIssueResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_assign_issue',
    {
      issueKey,
      accountId: null,
    },
    client
  );
  return {
    success: true,
    issueKey,
  };
}
