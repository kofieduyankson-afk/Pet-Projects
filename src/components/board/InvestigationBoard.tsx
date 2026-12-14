"use client";

import { useCallback, useMemo, useState } from "react";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import PersonNode from "./PersonNode";
import TaskNode from "./TaskNode";

import {
  ArrowDownUp,
  CalendarDays,
  Link2,
  Plus,
  ScanSearch,
  Users,
} from "lucide-react";

const initialNodes: Node[] = [
  {
    id: "project",
    type: "input",
    position: { x: 350, y: 35 },
    data: { label: "PROJECT 001 · WEBSITE LAUNCH" },
    style: {
      width: 260,
      padding: "18px",
      background: "#29251f",
      color: "#f0c98b",
      border: "1px solid #80613b",
      borderRadius: "5px",
      fontFamily: "monospace",
      fontSize: "11px",
      fontWeight: 700,
      letterSpacing: "1px",
    },
  },
  {
    id: "ama",
    type: "person",
    position: { x: 100, y: 190 },
    data: {
      name: "Ama Mensah",
      role: "Frontend Developer",
      department: "Engineering",
      employmentType: "EMPLOYEE",
      initials: "AM",
      color: "#a65d45",
    },
  },
  {
    id: "kojo",
    type: "person",
    position: { x: 490, y: 190 },
    data: {
      name: "Kojo Asare",
      role: "UI/UX Designer",
      department: "Design",
      employmentType: "CONTRACTOR",
      initials: "KA",
      color: "#587e78",
    },
  },
  {
    id: "design",
    type: "task",
    position: { x: 490, y: 390 },
    data: {
      title: "Approve homepage design",
      status: "IN_PROGRESS",
      assignee: "Kojo Asare",
      dueDate: "Oct 24, 2026",
    },
  },
  {
    id: "frontend",
    type: "task",
    position: { x: 100, y: 390 },
    data: {
      title: "Implement homepage",
      status: "TODO",
      assignee: "Ama Mensah",
      dueDate: "Oct 28, 2026",
    },
  },
];

const initialEdges: Edge[] = [
  {
    id: "e-project-ama",
    source: "project",
    target: "ama",
    label: "TEAM MEMBER",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#ba684c", strokeWidth: 2 },
    labelStyle: { fill: "#d6b49b", fontSize: 10 },
    labelBgStyle: { fill: "#211f1b" },
  },
  {
    id: "e-project-kojo",
    source: "project",
    target: "kojo",
    label: "TEAM MEMBER",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#ba684c", strokeWidth: 2 },
    labelStyle: { fill: "#d6b49b", fontSize: 10 },
    labelBgStyle: { fill: "#211f1b" },
  },
  {
    id: "e-kojo-design",
    source: "kojo",
    target: "design",
    label: "RESPONSIBLE FOR",
    type: "smoothstep",
    style: { stroke: "#779e91", strokeWidth: 2 },
    labelStyle: { fill: "#b1d2c4", fontSize: 10 },
    labelBgStyle: { fill: "#211f1b" },
  },
  {
    id: "e-design-frontend",
    source: "design",
    target: "frontend",
    label: "ENABLES",
    type: "smoothstep",
    animated: true,
    style: { stroke: "#c69b57", strokeWidth: 2, strokeDasharray: "6 4" },
    labelStyle: { fill: "#e6c78f", fontSize: 10 },
    labelBgStyle: { fill: "#211f1b" },
  },
  {
    id: "e-ama-frontend",
    source: "ama",
    target: "frontend",
    label: "RESPONSIBLE FOR",
    type: "smoothstep",
    style: { stroke: "#779e91", strokeWidth: 2 },
    labelStyle: { fill: "#b1d2c4", fontSize: 10 },
    labelBgStyle: { fill: "#211f1b" },
  },
];

export default function InvestigationBoard() {
  const nodeTypes = useMemo(
    () => ({
      person: PersonNode,
      task: TaskNode,
    }),
    [],
  );

  const [nodes, setNodes, onNodesChange] =
    useNodesState(initialNodes);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState(initialEdges);

  const [selectedNode, setSelectedNode] = useState<string | null>(
    null,
  );

  const [search, setSearch] = useState("");

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((currentEdges) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            label: "RELATED TO",
            style: { stroke: "#ba684c", strokeWidth: 2 },
            labelStyle: { fill: "#d6b49b", fontSize: 10 },
            labelBgStyle: { fill: "#211f1b" },
          },
          currentEdges,
        ),
      );
    },
    [setEdges],
  );

  const addPerson = () => {
    const id = `person-${Date.now()}`;

    setNodes((current) => [
      ...current,
      {
        id,
        type: "person",
        position: {
          x: 180 + Math.random() * 350,
          y: 140 + Math.random() * 250,
        },
        data: {
          name: "New Person",
          role: "New Role",
          department: "Unassigned",
          employmentType: "OTHER",
          initials: "NP",
          color: "#8b7355",
        },
      },
    ]);

    setSelectedNode(id);
  };

  const addTask = () => {
    const id = `task-${Date.now()}`;

    setNodes((current) => [
      ...current,
      {
        id,
        type: "task",
        position: {
          x: 180 + Math.random() * 350,
          y: 140 + Math.random() * 250,
        },
        data: {
          title: "New task",
          status: "TODO",
          assignee: "Unassigned",
          dueDate: "Not set",
        },
      },
    ]);

    setSelectedNode(id);
  };

  const filteredNodes = nodes.map((node) => ({
    ...node,
    style: {
      ...node.style,
      opacity:
        !search ||
        JSON.stringify(node.data)
          .toLowerCase()
          .includes(search.toLowerCase())
          ? 1
          : 0.16,
    },
  }));

  const selected = nodes.find((node) => node.id === selectedNode);

  return (
    <div className="investigation-layout">
      <section className="board-workspace">
        <div className="board-toolbar">
          <div className="board-toolbar-title">
            <div className="board-icon">
              <ScanSearch size={19} />
            </div>
            <div>
              <h2>Investigation board</h2>
              <p>PROJECT 001 / WEBSITE LAUNCH</p>
            </div>
          </div>

          <div className="board-actions">
            <button className="board-action" onClick={addPerson}>
              <Users size={15} />
              <span>Add person</span>
            </button>
            <button className="board-action" onClick={addTask}>
              <Plus size={15} />
              <span>Add task</span>
            </button>
          </div>
        </div>

        <div className="board-search">
          <ScanSearch size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search people, tasks and evidence..."
            aria-label="Search board nodes"
          />
          <span>{nodes.length} ITEMS</span>
        </div>

        <div className="board-canvas">
          <div className="canvas-stamp">
            <span>CASE FILE</span>
            <strong>CB-001</strong>
            <span>INTERNAL / ACTIVE</span>
          </div>

          <ReactFlow
            nodes={filteredNodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => setSelectedNode(node.id)}
            onPaneClick={() => setSelectedNode(null)}
            defaultEdgeOptions={{ type: "smoothstep" }}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            minZoom={0.25}
            maxZoom={1.8}
            deleteKeyCode={["Backspace", "Delete"]}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color="#574b3d"
            />
            <Controls />
            <MiniMap
              nodeColor={(node) =>
                node.type === "person"
                  ? "#a65d45"
                  : node.type === "task"
                    ? "#587e78"
                    : "#c69b57"
              }
              maskColor="rgba(20, 19, 17, 0.7)"
            />
          </ReactFlow>
        </div>

        <div className="board-footer">
          <span>
            <span className="live-dot" />
            LOCAL WORKSPACE
          </span>
          <span>
            <ArrowDownUp size={13} /> Drag to arrange · Connect card handles
          </span>
        </div>
      </section>

      <aside className="inspector">
        <div className="inspector-heading">
          <div>
            <span className="section-eyebrow">CASE INTELLIGENCE</span>
            <h3>Board inspector</h3>
          </div>
          <Link2 size={17} />
        </div>

        {selected ? (
          <div className="inspector-content">
            <span className="section-eyebrow">SELECTED ITEM</span>
            <h4>
              {String(
                selected.data.name ?? selected.data.title ?? selected.data.label ?? selected.id,
              )}
            </h4>
            <p className="inspector-description">
              {selected.type === "person"
                ? "Person profile on this investigation board."
                : selected.type === "task"
                  ? "Task record and its project dependencies."
                  : "Project overview and investigation details."}
            </p>

            <div className="inspector-field">
              <span>Record ID</span>
              <strong>{selected.id}</strong>
            </div>
            <div className="inspector-field">
              <span>Board connections</span>
              <strong>
                {edges.filter(
                  (edge) =>
                    edge.source === selected.id ||
                    edge.target === selected.id,
                ).length}
              </strong>
            </div>

            <div className="inspector-note">
              <Link2 size={15} />
              Drag a connection handle to another card to create a relationship.
            </div>
          </div>
        ) : (
          <div className="inspector-empty">
            <div className="inspector-empty-icon">
              <ScanSearch size={24} />
            </div>
            <h4>Select a board item</h4>
            <p>
              Choose a person or task to inspect its details and connections.
            </p>
          </div>
        )}

        <div className="inspector-section">
          <div className="inspector-section-heading">
            <CalendarDays size={15} />
            <span>PROJECT MILESTONES</span>
          </div>

          <div className="milestone">
            <span className="milestone-dot complete" />
            <div>
              <strong>Project kickoff</strong>
              <span>Oct 18, 2026</span>
            </div>
            <span className="milestone-state">DONE</span>
          </div>

          <div className="milestone">
            <span className="milestone-dot current" />
            <div>
              <strong>Design approval</strong>
              <span>Oct 24, 2026</span>
            </div>
            <span className="milestone-state">ACTIVE</span>
          </div>

          <div className="milestone">
            <span className="milestone-dot upcoming" />
            <div>
              <strong>Website launch</strong>
              <span>Oct 30, 2026</span>
            </div>
            <span className="milestone-state">UP NEXT</span>
          </div>
        </div>
      </aside>
    </div>
  );
}