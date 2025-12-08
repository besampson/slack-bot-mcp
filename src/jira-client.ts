/**
 * Jira Client Utility
 * 
 * Handles authentication and API calls to Jira using Personal Access Token (PAT)
 */

export interface JiraConfig {
  baseUrl: string;
  token: string;
}

export interface JiraIssue {
  id: string;
  key: string;
  self: string;
  fields: {
    summary: string;
    description?: string;
    status: {
      name: string;
      id: string;
    };
    issuetype: {
      name: string;
      id: string;
    };
    priority?: {
      name: string;
      id: string;
    };
    assignee?: {
      displayName: string;
      emailAddress: string;
      accountId: string;
    };
    reporter?: {
      displayName: string;
      emailAddress: string;
      accountId: string;
    };
    created: string;
    updated: string;
    [key: string]: any;
  };
}

export interface JiraProject {
  id: string;
  key: string;
  name: string;
  projectTypeKey: string;
  description?: string;
  lead?: {
    displayName: string;
    accountId: string;
  };
}

export interface JiraTransition {
  id: string;
  name: string;
  to: {
    id: string;
    name: string;
  };
}

export interface CreateIssueInput {
  project: string; // Project key
  summary: string;
  description?: string;
  issuetype: string; // e.g., "Bug", "Task", "Story"
  priority?: string; // e.g., "High", "Medium", "Low"
  assignee?: string; // Account ID
  labels?: string[];
  components?: string[];
}

export interface UpdateIssueInput {
  summary?: string;
  description?: string;
  priority?: string;
  assignee?: string;
  labels?: string[];
  components?: string[];
}

export class JiraClient {
  private baseUrl: string;
  private token: string;

  constructor(config: JiraConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.token = config.token;
  }

  /**
   * Make an authenticated API request to Jira
   */
  private async request<T>(
    method: string,
    endpoint: string,
    body?: any
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const options: RequestInit = {
      method,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Jira API Error (${response.status}): ${errorText}`
      );
    }

    // Some endpoints return 204 No Content
    if (response.status === 204) {
      return {} as T;
    }

    return response.json() as Promise<T>;
  }

  /**
   * Get issue by key
   */
  async getIssue(issueKey: string): Promise<JiraIssue> {
    return this.request<JiraIssue>(
      'GET',
      `/rest/api/2/issue/${issueKey}`
    );
  }

  /**
   * Create a new issue
   */
  async createIssue(input: CreateIssueInput): Promise<JiraIssue> {
    const body: any = {
      fields: {
        project: {
          key: input.project,
        },
        summary: input.summary,
        issuetype: {
          name: input.issuetype,
        },
      },
    };

    if (input.description) {
      body.fields.description = input.description;
    }

    if (input.priority) {
      body.fields.priority = {
        name: input.priority,
      };
    }

    if (input.assignee) {
      body.fields.assignee = {
        accountId: input.assignee,
      };
    }

    if (input.labels && input.labels.length > 0) {
      body.fields.labels = input.labels;
    }

    if (input.components && input.components.length > 0) {
      body.fields.components = input.components.map((name) => ({ name }));
    }

    return this.request<JiraIssue>('POST', '/rest/api/2/issue', body);
  }

  /**
   * Update an existing issue
   */
  async updateIssue(
    issueKey: string,
    input: UpdateIssueInput
  ): Promise<void> {
    const body: any = {
      fields: {},
    };

    if (input.summary) {
      body.fields.summary = input.summary;
    }

    if (input.description) {
      body.fields.description = input.description;
    }

    if (input.priority) {
      body.fields.priority = {
        name: input.priority,
      };
    }

    if (input.assignee) {
      body.fields.assignee = {
        accountId: input.assignee,
      };
    }

    if (input.labels) {
      body.fields.labels = input.labels;
    }

    if (input.components) {
      body.fields.components = input.components.map((name) => ({ name }));
    }

    await this.request<void>('PUT', `/rest/api/2/issue/${issueKey}`, body);
  }

  /**
   * Delete an issue
   */
  async deleteIssue(issueKey: string): Promise<void> {
    await this.request<void>('DELETE', `/rest/api/2/issue/${issueKey}`);
  }

  /**
   * Get available transitions for an issue
   */
  async getTransitions(issueKey: string): Promise<JiraTransition[]> {
    const result = await this.request<{ transitions: JiraTransition[] }>(
      'GET',
      `/rest/api/2/issue/${issueKey}/transitions`
    );
    return result.transitions;
  }

  /**
   * Transition an issue to a new status
   */
  async transitionIssue(
    issueKey: string,
    transitionId: string,
    comment?: string
  ): Promise<void> {
    const body: any = {
      transition: {
        id: transitionId,
      },
    };

    if (comment) {
      body.update = {
        comment: [
          {
            add: {
              body: comment,
            },
          },
        ],
      };
    }

    await this.request<void>(
      'POST',
      `/rest/api/2/issue/${issueKey}/transitions`,
      body
    );
  }

  /**
   * Search for issues using JQL
   */
  async searchIssues(
    jql: string,
    maxResults: number = 50
  ): Promise<{ issues: JiraIssue[]; total: number }> {
    const result = await this.request<{
      issues: JiraIssue[];
      total: number;
      maxResults: number;
      startAt: number;
    }>('POST', '/rest/api/2/search', {
      jql,
      maxResults,
      fields: [
        'summary',
        'status',
        'assignee',
        'reporter',
        'priority',
        'issuetype',
        'created',
        'updated',
        'description',
      ],
    });

    return {
      issues: result.issues,
      total: result.total,
    };
  }

  /**
   * Add a comment to an issue
   */
  async addComment(issueKey: string, comment: string): Promise<void> {
    await this.request<void>('POST', `/rest/api/2/issue/${issueKey}/comment`, {
      body: comment,
    });
  }

  /**
   * Get all projects
   */
  async getProjects(): Promise<JiraProject[]> {
    return this.request<JiraProject[]>('GET', '/rest/api/2/project');
  }

  /**
   * Get project by key
   */
  async getProject(projectKey: string): Promise<JiraProject> {
    return this.request<JiraProject>(
      'GET',
      `/rest/api/2/project/${projectKey}`
    );
  }

  /**
   * Assign issue to user
   */
  async assignIssue(issueKey: string, accountId: string): Promise<void> {
    await this.request<void>('PUT', `/rest/api/2/issue/${issueKey}/assignee`, {
      accountId,
    });
  }

  /**
   * Get current user's permissions
   */
  async getMyPermissions(): Promise<any> {
    return this.request<any>(
      'GET',
      '/rest/api/2/mypermissions?permissions=BROWSE_PROJECTS,EDIT_ISSUES'
    );
  }
}

/**
 * Initialize Jira client from environment variables
 */
export function createJiraClient(): JiraClient {
  const baseUrl = process.env.JIRA_BASE_URL;
  const token = process.env.JIRA_TOKEN;

  if (!baseUrl) {
    throw new Error('JIRA_BASE_URL environment variable is required');
  }

  if (!token) {
    throw new Error('JIRA_TOKEN environment variable is required');
  }

  return new JiraClient({ baseUrl, token });
}

/**
 * Call an MCP tool through the Jira client
 */
export async function callJiraTool<T = any>(
  toolName: string,
  input: Record<string, any>,
  client: JiraClient
): Promise<T> {
  try {
    switch (toolName) {
      case 'jira_get_issue':
        return (await client.getIssue(input.issueKey)) as T;
      
      case 'jira_create_issue':
        return (await client.createIssue(input as CreateIssueInput)) as T;
      
      case 'jira_update_issue':
        return (await client.updateIssue(input.issueKey, input.updates)) as T;
      
      case 'jira_delete_issue':
        await client.deleteIssue(input.issueKey);
        return { success: true } as T;
      
      case 'jira_get_transitions':
        return (await client.getTransitions(input.issueKey)) as T;
      
      case 'jira_transition_issue':
        await client.transitionIssue(
          input.issueKey,
          input.transitionId,
          input.comment
        );
        return { success: true } as T;
      
      case 'jira_search_issues':
        return (await client.searchIssues(input.jql, input.maxResults)) as T;
      
      case 'jira_add_comment':
        await client.addComment(input.issueKey, input.comment);
        return { success: true } as T;
      
      case 'jira_get_projects':
        return (await client.getProjects()) as T;
      
      case 'jira_get_project':
        return (await client.getProject(input.projectKey)) as T;
      
      case 'jira_assign_issue':
        await client.assignIssue(input.issueKey, input.accountId);
        return { success: true } as T;
      
      default:
        throw new Error(`Unknown tool: ${toolName}`);
    }
  } catch (error: any) {
    throw new Error(`Jira Tool Error (${toolName}): ${error.message}`);
  }
}
