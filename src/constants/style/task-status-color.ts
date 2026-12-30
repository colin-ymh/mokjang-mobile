import {STATUS_COLOR} from './color';

const taskStatusColors: Readonly<Partial<Record<string, string>>> = {
  reserve: STATUS_COLOR.RESERVE,
  inProgress: STATUS_COLOR.IN_PROGRESS,
  done: STATUS_COLOR.DONE,
  pending: STATUS_COLOR.PENDING,
  canceled: STATUS_COLOR.CANCELED,
  completed: STATUS_COLOR.COMPLETED,
};

export function getTaskStatusColor(status: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(taskStatusColors, status)
    ? taskStatusColors[status]
    : undefined;
}
