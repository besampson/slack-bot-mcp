import {
  callJiraTool,
  createJiraClient,
  JiraTransition,
} from '../../../src/jira-client.js';

export interface TransitionIssueInput {
  issueKey: string;
  transitionId: string;
  comment?: string;
}

export interface TransitionIssueResponse {
  success: boolean;
  issueKey: string;
}

export interface GetTransitionsResponse {
  transitions: JiraTransition[];
}

/**
 * Get available transitions for an issue
 * 
 * @example
 * const { transitions } = await getTransitions('PROJ-123');
 * // Find the "Done" transition
 * const doneTransition = transitions.find(t => t.name === 'Done');
 */
export async function getTransitions(
  issueKey: string
): Promise<GetTransitionsResponse> {
  const client = createJiraClient();
  const transitions = await callJiraTool<JiraTransition[]>(
    'jira_get_transitions',
    { issueKey },
    client
  );
  return { transitions };
}

/**
 * Transition an issue to a new status
 * 
 * @example
 * await transitionIssue({
 *   issueKey: 'PROJ-123',
 *   transitionId: '31',
 *   comment: 'Moving to Done',
 * });
 */
export async function transitionIssue(
  input: TransitionIssueInput
): Promise<TransitionIssueResponse> {
  const client = createJiraClient();
  await callJiraTool<void>(
    'jira_transition_issue',
    {
      issueKey: input.issueKey,
      transitionId: input.transitionId,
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
 * Close an issue (find and execute the close transition)
 * 
 * @example
 * await closeIssue('PROJ-123', 'Issue resolved');
 */
export async function closeIssue(
  issueKey: string,
  comment?: string
): Promise<TransitionIssueResponse> {
  const { transitions } = await getTransitions(issueKey);
  
  // Common close transition names
  const closeTransition = transitions.find(
    (t) =>
      t.name.toLowerCase() === 'close' ||
      t.name.toLowerCase() === 'closed' ||
      t.name.toLowerCase() === 'done' ||
      t.to.name.toLowerCase() === 'closed' ||
      t.to.name.toLowerCase() === 'done'
  );

  if (!closeTransition) {
    throw new Error(
      `No close transition found for issue ${issueKey}. Available transitions: ${transitions.map((t) => t.name).join(', ')}`
    );
  }

  return transitionIssue({
    issueKey,
    transitionId: closeTransition.id,
    comment,
  });
}

/**
 * Reopen an issue (find and execute the reopen transition)
 */
export async function reopenIssue(
  issueKey: string,
  comment?: string
): Promise<TransitionIssueResponse> {
  const { transitions } = await getTransitions(issueKey);
  
  const reopenTransition = transitions.find(
    (t) =>
      t.name.toLowerCase() === 'reopen' ||
      t.name.toLowerCase() === 'reopened' ||
      t.to.name.toLowerCase() === 'open' ||
      t.to.name.toLowerCase() === 'reopened'
  );

  if (!reopenTransition) {
    throw new Error(
      `No reopen transition found for issue ${issueKey}. Available transitions: ${transitions.map((t) => t.name).join(', ')}`
    );
  }

  return transitionIssue({
    issueKey,
    transitionId: reopenTransition.id,
    comment,
  });
}

/**
 * Start progress on an issue
 */
export async function startProgress(
  issueKey: string,
  comment?: string
): Promise<TransitionIssueResponse> {
  const { transitions } = await getTransitions(issueKey);
  
  const startTransition = transitions.find(
    (t) =>
      t.name.toLowerCase().includes('start') ||
      t.name.toLowerCase().includes('in progress') ||
      t.to.name.toLowerCase().includes('in progress')
  );

  if (!startTransition) {
    throw new Error(
      `No start/in progress transition found for issue ${issueKey}. Available transitions: ${transitions.map((t) => t.name).join(', ')}`
    );
  }

  return transitionIssue({
    issueKey,
    transitionId: startTransition.id,
    comment,
  });
}

/**
 * Transition issue by transition name
 */
export async function transitionIssueByName(
  issueKey: string,
  transitionName: string,
  comment?: string
): Promise<TransitionIssueResponse> {
  const { transitions } = await getTransitions(issueKey);
  
  const transition = transitions.find(
    (t) => t.name.toLowerCase() === transitionName.toLowerCase()
  );

  if (!transition) {
    throw new Error(
      `Transition "${transitionName}" not found for issue ${issueKey}. Available transitions: ${transitions.map((t) => t.name).join(', ')}`
    );
  }

  return transitionIssue({
    issueKey,
    transitionId: transition.id,
    comment,
  });
}
