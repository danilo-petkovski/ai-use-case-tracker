// Allowed values, spelled exactly as in the CHECK constraints in
// supabase/migrations/20261210000001_schema.sql. Change both together.

export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other'] as const

// Note the space in 'In use'.
export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected'] as const
