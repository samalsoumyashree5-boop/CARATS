import { Type, type FunctionDeclaration } from '@google/genai';

export const READ_ONLY_TOOLS = new Set([
  'list_tasks',
  'get_calendar',
  'list_projects',
  'search_notes',
  'list_documents',
]);

export const caratsFunctionDeclarations: FunctionDeclaration[] = [
  {
    name: 'list_tasks',
    description:
      'Read-only lookup of user tasks filtered by status, priority, or project_id.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: {
          type: Type.STRING,
          description: 'Optional status filter: pending, in_progress, or completed',
        },
        priority: {
          type: Type.STRING,
          description: 'Optional priority filter: low, medium, high, or critical',
        },
        project_id: {
          type: Type.STRING,
          description: 'Optional project UUID filter',
        },
      },
    },
  },
  {
    name: 'get_calendar',
    description: 'Read-only lookup of scheduled calendar events within a date range.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        start_date: {
          type: Type.STRING,
          description: 'ISO date/time range start',
        },
        end_date: {
          type: Type.STRING,
          description: 'ISO date/time range end',
        },
      },
    },
  },
  {
    name: 'list_projects',
    description: 'Read-only lookup of user projects and their milestones.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: {
          type: Type.STRING,
          description: 'Optional status filter: planning, active, on_hold, completed, archived',
        },
      },
    },
  },
  {
    name: 'search_notes',
    description: 'Read-only search over user notes by keyword or folder.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Search keyword' },
        folder: { type: Type.STRING, description: 'Optional folder filter' },
      },
    },
  },
  {
    name: 'list_documents',
    description: 'Read-only lookup of uploaded user documents and extracted metadata.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: { type: Type.STRING, description: 'Optional filename or content keyword' },
      },
    },
  },
  {
    name: 'create_task',
    description:
      'Propose creating a new task. Always requires user confirmation before execution.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Concise task title' },
        description: { type: Type.STRING, description: 'Task details or acceptance criteria' },
        due_date: {
          type: Type.STRING,
          description: 'ISO-8601 due date-time string, if applicable',
        },
        priority: {
          type: Type.STRING,
          description: 'One of: low, medium, high, critical',
        },
        category: { type: Type.STRING, description: 'Category such as Engineering, Study, Health, Finance, Ops' },
        estimated_minutes: {
          type: Type.INTEGER,
          description: 'Estimated time in minutes (5-1440)',
        },
        project_id: { type: Type.STRING, description: 'Optional project UUID' },
        subtasks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Optional list of subtask titles',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'update_task',
    description:
      'Propose updating an existing task (reschedule due_date, change priority, status, title, or duration). Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        task_id: { type: Type.STRING, description: 'UUID of the existing task' },
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        due_date: { type: Type.STRING },
        priority: { type: Type.STRING },
        status: { type: Type.STRING, description: 'pending, in_progress, or completed' },
        category: { type: Type.STRING },
        estimated_minutes: { type: Type.INTEGER },
      },
      required: ['task_id'],
    },
  },
  {
    name: 'delete_task',
    description: 'Propose deleting a task by UUID. Requires explicit confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        task_id: { type: Type.STRING, description: 'UUID of the task to delete' },
        reason: { type: Type.STRING, description: 'Why this task should be removed' },
      },
      required: ['task_id'],
    },
  },
  {
    name: 'create_event',
    description:
      'Propose scheduling a calendar event or time block. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Event title' },
        description: { type: Type.STRING, description: 'Event details' },
        start_time: { type: Type.STRING, description: 'ISO-8601 start timestamp' },
        end_time: { type: Type.STRING, description: 'ISO-8601 end timestamp' },
        category: { type: Type.STRING, description: 'Focus, Study, Meeting, Deep Work, Health' },
        location: { type: Type.STRING },
        project_id: { type: Type.STRING },
        task_id: { type: Type.STRING },
      },
      required: ['title', 'start_time', 'end_time'],
    },
  },
  {
    name: 'update_event',
    description: 'Propose updating/rescheduling an existing calendar event. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        event_id: { type: Type.STRING, description: 'UUID of the event' },
        title: { type: Type.STRING },
        start_time: { type: Type.STRING },
        end_time: { type: Type.STRING },
        category: { type: Type.STRING },
      },
      required: ['event_id'],
    },
  },
  {
    name: 'delete_event',
    description: 'Propose removing a calendar event. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        event_id: { type: Type.STRING, description: 'UUID of the event to delete' },
        reason: { type: Type.STRING },
      },
      required: ['event_id'],
    },
  },
  {
    name: 'create_project',
    description:
      'Propose creating a new project with optional milestones. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Project name' },
        description: { type: Type.STRING },
        start_date: { type: Type.STRING, description: 'YYYY-MM-DD' },
        deadline: { type: Type.STRING, description: 'YYYY-MM-DD' },
        status: { type: Type.STRING, description: 'planning or active' },
        milestones: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Optional list of milestone titles',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'generate_daily_plan',
    description:
      'Propose a structured daily or multi-day time-blocked execution plan creating calendar blocks and/or prioritized tasks. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        plan_title: { type: Type.STRING, description: 'Summary name for this operational plan' },
        date: { type: Type.STRING, description: 'Target date YYYY-MM-DD' },
        blocks: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              start_time: { type: Type.STRING, description: 'ISO-8601 timestamp' },
              end_time: { type: Type.STRING, description: 'ISO-8601 timestamp' },
              category: { type: Type.STRING },
              task_id: { type: Type.STRING },
            },
            required: ['title', 'start_time', 'end_time'],
          },
        },
      },
      required: ['plan_title', 'blocks'],
    },
  },
  {
    name: 'create_note',
    description: 'Propose saving a structured note or summary into Smart Notes. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        content: { type: Type.STRING },
        folder: { type: Type.STRING },
        tags: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['title', 'content'],
    },
  },
  {
    name: 'summarize_document',
    description:
      'Propose generating and saving an AI summary and extracted deadlines for an uploaded document. Requires confirmation.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        document_id: { type: Type.STRING, description: 'UUID of the uploaded document' },
      },
      required: ['document_id'],
    },
  },
];
