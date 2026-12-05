export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent' | 'critical';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';
export type SubscriptionTier = 'starter' | 'pro' | 'team';
export type ThemeMode = 'light' | 'dark' | 'midnight' | 'system';
export type AutomationTriggerType =
  | 'daily_briefing'
  | 'deadline_alert'
  | 'overdue_alert'
  | 'weekly_summary'
  | 'workload_rebalance';
export type NotificationType = 'info' | 'warning' | 'critical' | 'success' | 'briefing';
export type MessageActionStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: string | null;
  timezone: string;
  subscription_tier: SubscriptionTier;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  due_date: string | null;
  completed: boolean;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string;
  start_date: string | null;
  deadline: string | null;
  status: ProjectStatus;
  progress: number;
  color: string;
  milestones: ProjectMilestone[];
  created_at: string;
  updated_at: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  description: string;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  estimated_minutes: number;
  position: number;
  subtasks: TaskSubtask[];
  ai_generated: boolean;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  project?: Pick<Project, 'id' | 'name' | 'color'> | null;
}

export interface CalendarEvent {
  id: string;
  user_id: string;
  project_id: string | null;
  task_id: string | null;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  all_day: boolean;
  category: string;
  location: string;
  color: string;
  reminder_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  project_id: string | null;
  title: string;
  content: string;
  folder: string;
  tags: string[];
  pinned: boolean;
  ai_summary: string | null;
  related_note_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface ExtractedDeadline {
  title: string;
  date: string;
  priority: TaskPriority;
  context?: string;
}

export interface DocumentRecord {
  id: string;
  user_id: string;
  project_id: string | null;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  extracted_text: string;
  ai_summary: string | null;
  extracted_deadlines: ExtractedDeadline[];
  key_points: string[];
  status: 'processing' | 'ready' | 'error';
  created_at: string;
  updated_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  context_summary: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export type ProposedActionType =
  | 'create_task'
  | 'update_task'
  | 'delete_task'
  | 'create_event'
  | 'update_event'
  | 'delete_event'
  | 'create_project'
  | 'generate_daily_plan'
  | 'create_note'
  | 'summarize_document';

export interface ProposedAction {
  id: string;
  type: ProposedActionType;
  label: string;
  description: string;
  destructive?: boolean;
  payload: Record<string, unknown>;
}

export interface Message {
  id: string;
  user_id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  proposed_actions: ProposedAction[];
  action_status: MessageActionStatus;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Automation {
  id: string;
  user_id: string;
  name: string;
  description: string;
  trigger_type: AutomationTriggerType;
  schedule_cron: string;
  enabled: boolean;
  config: Record<string, unknown>;
  last_run_at: string | null;
  last_run_status: 'success' | 'error' | 'skipped' | null;
  last_run_output: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  category: string;
  action_url: string | null;
  read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  id: string;
  user_id: string;
  theme: ThemeMode;
  work_start_hour: number;
  work_end_hour: number;
  preferred_focus_block: number;
  daily_briefing_enabled: boolean;
  briefing_hour: number;
  email_alerts: boolean;
  ai_auto_categorize: boolean;
  timezone: string;
  created_at: string;
  updated_at: string;
}

export interface EnvConfigStatus {
  supabaseConfigured: boolean;
  supabaseServiceConfigured: boolean;
  geminiConfigured: boolean;
  cronConfigured: boolean;
  geminiModel?: string;
  geminiFallbackModel?: string;
  staleGeminiModelOverride?: string | null;
  missingVars: string[];
}
