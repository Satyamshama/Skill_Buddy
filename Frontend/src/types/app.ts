export interface WorkflowStep {
  id: string;
  name: string;
  label: string;
  description: string;
  instruction: string;
  tools: string[];
  estimatedDuration: number;
}

export interface WorkflowGuide {
  id: string;
  name: string;
  displayName: string;
  description: string;
  icon: string;
  category: string;
  steps: WorkflowStep[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

export interface GuideHistoryRecord {
  id: string;
  user_id: string;
  workflow_id: string;
  workflow_name: string;
  completed_steps: number;
  total_steps: number;
  duration_seconds: number;
  completed_at: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}
