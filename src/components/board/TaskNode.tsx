"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  AlertCircle,
  CheckCircle2,
  CircleDashed,
  Clock3,
} from "lucide-react";

export interface TaskNodeData extends Record<string, unknown> {
  title: string;
  status: string;
  assignee: string;
  dueDate: string;
}

export default function TaskNode({
  data,
  selected,
}: NodeProps & { data: TaskNodeData }) {
  const statusConfig: Record<
    string,
    { label: string; icon: typeof Clock3; className: string }
  > = {
    TODO: {
      label: "To do",
      icon: CircleDashed,
      className: "status-todo",
    },
    IN_PROGRESS: {
      label: "In progress",
      icon: Clock3,
      className: "status-progress",
    },
    BLOCKED: {
      label: "Blocked",
      icon: AlertCircle,
      className: "status-blocked",
    },
    DONE: {
      label: "Completed",
      icon: CheckCircle2,
      className: "status-done",
    },
  };

  const status = statusConfig[data.status] ?? statusConfig.TODO;
  const StatusIcon = status.icon;

  return (
    <div
      className={`task-card ${selected ? "node-selected" : ""}`}
      style={{ width: 230 }}
    >
      <Handle type="target" position={Position.Top} />

      <div className="task-card-header">
        <span className="evidence-label">TASK / EVIDENCE</span>
        <span className={`task-status ${status.className}`}>
          <StatusIcon size={12} />
          {status.label}
        </span>
      </div>

      <h3 className="task-title">{data.title}</h3>

      <div className="task-metadata">
        <span>Assigned to</span>
        <strong>{data.assignee}</strong>
      </div>

      <div className="task-metadata">
        <span>Target date</span>
        <strong>{data.dueDate}</strong>
      </div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}