import { z } from "zod";

/** Values of `activity_logs.entity_type`: the names of the logged tables. */
export const ENTITY_TYPES = ["clients", "projects", "tasks"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const entityTypeSchema = z.enum(ENTITY_TYPES);

/** Singular, for "created client …". */
export const ENTITY_NOUNS: Record<EntityType, string> = {
  clients: "client",
  projects: "project",
  tasks: "task",
};

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  clients: "Clients",
  projects: "Projects",
  tasks: "Tasks",
};
