import {
  callJiraTool,
  createJiraClient,
  JiraProject,
} from '../../../src/jira-client.js';

export interface GetProjectsResponse {
  projects: JiraProject[];
}

export interface GetProjectResponse {
  project: JiraProject;
}

/**
 * Get all Jira projects
 * 
 * @example
 * const { projects } = await getProjects();
 */
export async function getProjects(): Promise<GetProjectsResponse> {
  const client = createJiraClient();
  const projects = await callJiraTool<JiraProject[]>(
    'jira_get_projects',
    {},
    client
  );
  return { projects };
}

/**
 * Get a specific project by key
 * 
 * @example
 * const { project } = await getProject('PROJ');
 */
export async function getProject(
  projectKey: string
): Promise<GetProjectResponse> {
  const client = createJiraClient();
  const project = await callJiraTool<JiraProject>(
    'jira_get_project',
    { projectKey },
    client
  );
  return { project };
}

/**
 * Find project by name
 */
export async function findProjectByName(
  name: string
): Promise<JiraProject | null> {
  const { projects } = await getProjects();
  return projects.find((p) => p.name.toLowerCase() === name.toLowerCase()) || null;
}

/**
 * Get project keys only
 */
export async function getProjectKeys(): Promise<string[]> {
  const { projects } = await getProjects();
  return projects.map((p) => p.key);
}
