/**
 * Task progress types for multi-stage operation tracking
 */

/**
 * Status of an individual task stage
 */
export type TaskStatus = 'pending' | 'in-progress' | 'completed';

/**
 * Definition of a single task stage
 */
export interface TaskStage {
  id: string;
  label: string;
  status: TaskStatus;
}

/**
 * Overall progress state for a multi-stage operation
 */
export interface TaskProgressState {
  isActive: boolean;
  tasks: TaskStage[];
}
