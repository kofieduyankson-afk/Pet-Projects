export type EmploymentType =
  | "EMPLOYEE"
  | "CONTRACTOR"
  | "INDEPENDENT"
  | "OTHER";

export type ProjectStatus =
  | "PLANNING"
  | "ACTIVE"
  | "ON_HOLD"
  | "COMPLETED";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "BLOCKED"
  | "DONE";

export interface Person {
  id: string;
  name: string;
  role: string;
  department: string;
  employmentType: EmploymentType;
  initials: string;
  color: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  status: TaskStatus;
  assigneeId: string;
  dueDate: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
  people: Person[];
  tasks: ProjectTask[];
}