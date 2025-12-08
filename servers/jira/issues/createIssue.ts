import {
  callJiraTool,
  createJiraClient,
  CreateIssueInput,
  JiraIssue,
} from '../../../src/jira-client.js';

export interface CreateIssueResponse {
  issue: JiraIssue;
  success: boolean;
}

/**
 * Create a new Jira issue
 * 
 * @example
 * const result = await createIssue({
 *   project: 'PROJ',
 *   summary: 'Bug in login page',
 *   description: 'Users cannot log in when...',
 *   issuetype: 'Bug',
 *   priority: 'High',
 * });
 */
export async function createIssue(
  input: CreateIssueInput
): Promise<CreateIssueResponse> {
  const client = createJiraClient();
  const issue = await callJiraTool<JiraIssue>(
    'jira_create_issue',
    input,
    client
  );
  return {
    issue,
    success: true,
  };
}

/**
 * Create multiple issues in bulk
 */
export async function createIssues(
  inputs: CreateIssueInput[]
): Promise<CreateIssueResponse[]> {
  const client = createJiraClient();
  const promises = inputs.map((input) =>
    callJiraTool<JiraIssue>('jira_create_issue', input, client).then(
      (issue) => ({
        issue,
        success: true,
      })
    )
  );
  return Promise.all(promises);
}

/**
 * Create a bug issue (shortcut)
 */
export async function createBug(
  project: string,
  summary: string,
  description?: string,
  priority?: string
): Promise<CreateIssueResponse> {
  return createIssue({
    project,
    summary,
    description,
    issuetype: 'Bug',
    priority,
  });
}

/**
 * Create a task issue (shortcut)
 */
export async function createTask(
  project: string,
  summary: string,
  description?: string,
  priority?: string
): Promise<CreateIssueResponse> {
  return createIssue({
    project,
    summary,
    description,
    issuetype: 'Task',
    priority,
  });
}

/**
 * Create a story issue (shortcut)
 */
export async function createStory(
  project: string,
  summary: string,
  description?: string,
  priority?: string
): Promise<CreateIssueResponse> {
  return createIssue({
    project,
    summary,
    description,
    issuetype: 'Story',
    priority,
  });
}
