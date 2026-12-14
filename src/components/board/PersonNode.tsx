"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { BriefcaseBusiness, UserRound } from "lucide-react";

export interface PersonNodeData extends Record<string, unknown> {
  name: string;
  role: string;
  department: string;
  employmentType: string;
  initials: string;
  color: string;
}

export default function PersonNode({
  data,
  selected,
}: NodeProps & { data: PersonNodeData }) {
  return (
    <div
      className={`person-card ${selected ? "node-selected" : ""}`}
      style={{ width: 230 }}
    >
      <Handle type="target" position={Position.Top} />

      <div className="person-card-header">
        <span className="evidence-label">PERSON OF INTEREST</span>
        <UserRound size={15} />
      </div>

      <div className="person-card-body">
        <div
          className="person-avatar"
          style={{ backgroundColor: data.color }}
        >
          {data.initials}
        </div>

        <div className="min-w-0">
          <h3 className="person-name">{data.name}</h3>
          <p className="person-role">{data.role}</p>
        </div>
      </div>

      <div className="person-card-footer">
        <span className="department-label">
          <BriefcaseBusiness size={12} />
          {data.department}
        </span>

        <span className="employment-label">
          {data.employmentType.replace("_", " ")}
        </span>
      </div>

      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}