export type UserRole = 'admin' | 'manager' | 'employee';
export type ClientStatus = 'active' | 'inactive' | 'prospect';
export type ProjectStatus = 'planning' | 'in-progress' | 'completed' | 'on-hold';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type InvoiceStatus = 'pending' | 'paid' | 'overdue';

export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  designation?: string;
  isActive?: boolean;
  createdAt?: string;
}

export interface Client {
  _id: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone?: string;
  address?: string;
  industry?: string;
  status: ClientStatus;
  createdBy?: User;
  createdAt?: string;
}

export interface Project {
  _id: string;
  projectName: string;
  description?: string;
  client: Client | string;
  projectManager?: User | string;
  teamMembers?: (User | string)[];
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  budget?: number;
  createdAt?: string;
}

export interface Task {
  _id: string;
  title: string;
  description?: string;
  project: Project | string;
  assignedTo?: User | string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  createdAt?: string;
}

export interface TimeLog {
  _id: string;
  task: Task | string;
  user: User | string;
  hoursWorked: number;
  workDate: string;
  description?: string;
}

export interface Comment {
  _id: string;
  message: string;
  task?: Task | string;
  project?: Project | string;
  user: User | string;
  createdAt?: string;
}

export interface File {
  _id: string;
  fileName: string;
  fileUrl: string;
  project?: Project | string;
  task?: Task | string;
  uploadedBy: User | string;
  uploadedAt?: string;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  client: Client | string;
  project?: Project | string;
  amount: number;
  status: InvoiceStatus;
  dueDate?: string;
  issuedDate?: string;
  items?: Array<{
    description?: string;
    quantity?: number;
    rate?: number;
    amount?: number;
  }>;
}

