import { z } from 'zod';

export const taskPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent', 'critical']);
export const taskStatusSchema = z.enum(['pending', 'in_progress', 'completed']);
export const projectStatusSchema = z.enum(['planning', 'active', 'on_hold', 'completed', 'archived']);

export const taskSubtaskSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  completed: z.boolean(),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().max(4000).optional().default(''),
  due_date: z.string().nullable().optional(),
  priority: taskPrioritySchema.default('medium'),
  status: taskStatusSchema.default('pending'),
  category: z.string().trim().min(1).max(60).default('General'),
  estimated_minutes: z.coerce.number().int().min(5).max(1440).default(30),
  project_id: z.string().uuid().nullable().optional(),
  subtasks: z.array(taskSubtaskSchema).optional().default([]),
  ai_generated: z.boolean().optional().default(false),
});

export const updateTaskSchema = createTaskSchema.partial().extend({
  position: z.number().int().min(0).optional(),
});

export const projectMilestoneSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(200),
  due_date: z.string().nullable().optional().default(null),
  completed: z.boolean().default(false),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required').max(150),
  description: z.string().max(4000).optional().default(''),
  start_date: z.string().nullable().optional(),
  deadline: z.string().nullable().optional(),
  status: projectStatusSchema.default('active'),
  progress: z.coerce.number().int().min(0).max(100).default(0),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#541326'),
  milestones: z.array(projectMilestoneSchema).optional().default([]),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(200),
  description: z.string().max(3000).optional().default(''),
  start_time: z.string().min(1, 'Start time is required'),
  end_time: z.string().min(1, 'End time is required'),
  all_day: z.boolean().optional().default(false),
  category: z.string().trim().min(1).max(60).default('Focus'),
  location: z.string().max(200).optional().default(''),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#821E3B'),
  reminder_minutes: z.coerce.number().int().min(0).max(10080).default(15),
  project_id: z.string().uuid().nullable().optional(),
  task_id: z.string().uuid().nullable().optional(),
});

export const updateEventSchema = createEventSchema.partial();

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Note title is required').max(200),
  content: z.string().max(50000).default(''),
  folder: z.string().trim().min(1).max(80).default('General'),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional().default([]),
  pinned: z.boolean().optional().default(false),
  project_id: z.string().uuid().nullable().optional(),
  ai_summary: z.string().nullable().optional(),
  related_note_ids: z.array(z.string().uuid()).optional().default([]),
});

export const updateNoteSchema = createNoteSchema.partial();

export const updateAutomationSchema = z.object({
  enabled: z.boolean().optional(),
  schedule_cron: z.string().min(5).max(100).optional(),
  config: z.record(z.string(), z.unknown()).optional(),
});

export const updateSettingsSchema = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().max(120).nullable().optional(),
  avatar_url: z.string().url().nullable().optional().or(z.literal('')),
  timezone: z.string().trim().min(1).max(80).optional(),
  theme: z.enum(['light', 'dark', 'midnight', 'system']).optional(),
  work_start_hour: z.coerce.number().int().min(0).max(23).optional(),
  work_end_hour: z.coerce.number().int().min(0).max(23).optional(),
  preferred_focus_block: z.coerce.number().int().min(15).max(240).optional(),
  daily_briefing_enabled: z.boolean().optional(),
  briefing_hour: z.coerce.number().int().min(0).max(23).optional(),
  email_alerts: z.boolean().optional(),
  ai_auto_categorize: z.boolean().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Please enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Must contain at least one letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Must contain at least one letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const proposedActionSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    'create_task',
    'update_task',
    'delete_task',
    'create_event',
    'update_event',
    'delete_event',
    'create_project',
    'generate_daily_plan',
    'create_note',
    'summarize_document',
  ]),
  label: z.string().min(1).max(200),
  description: z.string().max(1000),
  destructive: z.boolean().optional(),
  payload: z.record(z.string(), z.unknown()),
});

export const executeActionsSchema = z.object({
  messageId: z.string().uuid(),
  decision: z.enum(['confirm', 'reject']),
  actions: z.array(proposedActionSchema).optional(),
});
