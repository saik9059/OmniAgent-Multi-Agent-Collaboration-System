
export enum AgentRole {
  PLANNER = 'PLANNER',
  CODER = 'CODER',
  TESTER = 'TESTER',
  REVIEWER = 'REVIEWER'
}

export interface AgentStatus {
  role: AgentRole;
  status: 'idle' | 'working' | 'completed' | 'error';
  message: string;
}

export interface AgentLog {
  id: string;
  role: AgentRole;
  timestamp: Date;
  content: string;
  type: 'thought' | 'action' | 'result';
}

export interface TaskPlan {
  title: string;
  steps: {
    id: number;
    description: string;
    completed: boolean;
  }[];
}

export interface CodeOutput {
  filename: string;
  language: string;
  code: string;
}

export interface CollaborationState {
  task: string;
  isRunning: boolean;
  currentStep: number;
  plan: TaskPlan | null;
  logs: AgentLog[];
  codeOutputs: CodeOutput[];
}
