
    "use client";

    import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    } from "react";

    import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position,
    NodeResizer,
    applyNodeChanges,
    applyEdgeChanges,
    type Node,
    type Edge,
    type NodeProps,
    type NodeChange,
    type EdgeChange,
    type Connection,
    type OnConnect,
    } from "@xyflow/react";

    import "@xyflow/react/dist/style.css";

    import {
    ArrowLeft,
    Plus,
    Search,
    Users,
    Loader2,
    Network,
    UserRound,
    ImagePlus,
    Images,
    Upload,
    Trash2,
    FileImage,
    Camera,
     History,
      StickyNote,
      RotateCcw,
       Clock3,
       MessageSquare,
       Save,
    X,
    } from "lucide-react";

    import Link from "next/link";

    type Person = {
    id: string;
    name: string;
    alias?: string | null;
    role?: string | null;
    jobTitle?: string | null;
    department?: string | { name: string; color?: string | null } | null;
    email?: string | null;
    departmentColor?: string | null;
    employmentType?: string | null;
    bio?: string | null;
    avatarUrl?: string | null;
    };

    type Asset = {
    id: string;
    projectId: string;
    originalName: string;
    contentType: string;
    size: number;
    width: number | null;
    height: number | null;
    caption: string | null;
    createdAt: string;
    downloadUrl: string;
    };

    type PersonNodeData = {
    person: Person;
    };

    type ImageNodeData = {
    placementId: string;
    assetId: string;
    originalName: string;
    downloadUrl: string;
    caption: string | null;
    onResizeEnd: (width: number, height: number) => void;
    };

    type PersonFlowNode = Node<PersonNodeData, "person">;
    type ImageFlowNode = Node<ImageNodeData, "image">;
    type BoardFlowNode = PersonFlowNode | ImageFlowNode;

    type BoardResponse = {
    project: {
        id: string;
        name: string;
        description: string | null;
        status: string;
    };
    board: {
        id: string;
        name: string;
        viewportX: number;
        viewportY: number;
        zoom: number;
        nodes: Array<{
        id: string;
        type: string;
        positionX: number;
        positionY: number;
        person: Person | null;
        }>;
        edges: Array<{
        id: string;
        sourceNodeId: string;
        targetNodeId: string;
        lineType: string;
        label: string | null;
        relationship: {
            type: string;
            label: string | null;
        } | null;
        }>;
        assetPlacements: Array<{
        id: string;
        assetId: string;
        positionX: number;
        positionY: number;
        width: number | null;
        height: number | null;
        zIndex: number;
        caption: string | null;
        asset: Asset;
        }>;
    };
    };

    type AssetsResponse = {
    assets: Asset[];
    };
    type BoardRevision = {
  id: string;
  version: number;
  title: string | null;
  summary: string | null;
  createdAt: string;
  createdBy: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  notesCount: number;
};

type BoardNote = {
  id: string;
  boardId: string;
  revisionId: string | null;
  title: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string | null;
    email: string;
  } | null;
};

type RevisionDetail = BoardRevision & {
  snapshot: {
    board: {
      name: string;
    };
    nodes: Array<{
      id: string;
      type: string;
      person?: {
        name?: string;
      } | null;
    }>;
    edges: Array<{
      id: string;
    }>;
    assetPlacements: Array<{
      id: string;
    }>;
  };
};


function PersonCard({
  data,
  selected,
}: NodeProps<PersonFlowNode>) {
  const person = data.person;
  const [expanded, setExpanded] = useState(false);

  const initials = person.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  const departmentColor =
    person.departmentColor ||
    (typeof person.department === "object"
      ? person.department?.color
      : null) ||
    "#f97316";

  const departmentName =
    typeof person.department === "string"
      ? person.department || "Unassigned"
      : person.department?.name || "Unassigned";

  const jobTitle = person.jobTitle || person.role || "No job title";

  const employmentType = person.employmentType
    ? person.employmentType
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase())
    : "Not specified";

  return (
    <div
      className={`relative w-[270px] overflow-visible rounded-xl border bg-white shadow-lg transition ${
        selected
          ? "border-orange-500 ring-2 ring-orange-100"
          : "border-gray-200"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 !border-white !bg-orange-500"
      />

      {/* Person identity */}
      <div className="flex items-center gap-3 p-4">
        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold text-white"
          style={{ backgroundColor: departmentColor }}
        >
          {person.avatarUrl ? (
            <img
              src={person.avatarUrl}
              alt={person.name}
              draggable={false}
              className="h-full w-full object-cover"
            />
          ) : (
            initials || <UserRound size={18} />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-bold text-gray-900">
            {person.name}
          </h3>

          <p className="mt-1 truncate text-xs font-medium text-gray-600">
            {jobTitle}
          </p>
        </div>
      </div>

      {/* Department */}
      <div className="border-t border-gray-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: departmentColor }}
          />

          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Department
          </span>
        </div>

        <p className="mt-1 truncate pl-4 text-xs font-semibold text-gray-800">
          {departmentName}
        </p>
      </div>

      {/* Employment Type */}
      <div className="border-t border-gray-100 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
          Employment Type
        </p>

        <div className="mt-2">
          <span className="inline-flex items-center rounded-md bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
            {employmentType}
          </span>
          
        </div>
      </div>

      {/* Biography */}
      {person.bio && (
        <div className="border-t border-gray-100 px-4 py-3">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            About
          </p>

          <p
            className={`whitespace-pre-wrap text-xs leading-5 text-gray-600 ${
              expanded ? "" : "line-clamp-2"
            }`}
          >
            {person.bio}
          </p>

          {person.bio.length > 90 && (
            <button
              type="button"
              className="nodrag nopan mt-2 text-xs font-semibold text-orange-600 hover:text-orange-700"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? "Show less" : "More"}
            </button>
          )}
        </div>
      )}

      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 !border-white !bg-orange-500"
      />
    </div>
  );
}


    function ImageCard({
    data,
    selected,
    }: NodeProps<ImageFlowNode>) {
    return (
        <div
        className={`group relative h-full w-full overflow-hidden rounded-xl border bg-white shadow-lg ${
            selected
            ? "border-orange-500 ring-2 ring-orange-100"
            : "border-gray-200"
        }`}
        >
        <NodeResizer
            isVisible={selected}
            minWidth={140}
            minHeight={120}
            maxWidth={1200}
            maxHeight={1200}
            lineClassName="!border-orange-500"
            handleClassName="!h-3 !w-3 !rounded-sm !border-2 !border-white !bg-orange-500"
            onResizeEnd={(_, params) => {
            data.onResizeEnd(params.width, params.height);
            }}
        />

        <div className="flex h-full flex-col">
            <div className="flex min-h-9 items-center gap-2 border-b border-gray-100 bg-white px-3">
            <FileImage
                size={14}
                className="shrink-0 text-orange-500"
            />

            <p className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-700">
                {data.caption || data.originalName}
            </p>
            </div>

            <div className="min-h-0 flex-1 bg-gray-100">
            <img
                src={data.downloadUrl}
                alt={data.caption || data.originalName}
                draggable={false}
                className="h-full w-full select-none object-contain"
            />
            </div>

            <Handle
            type="target"
            position={Position.Top}
            className="!h-2.5 !w-2.5 !border-2 !border-white !bg-orange-500"
            />

            <Handle
            type="source"
            position={Position.Bottom}
            className="!h-2.5 !w-2.5 !border-2 !border-white !bg-orange-500"
            />
        </div>
        </div>
    );
    }

    const nodeTypes = {
    person: PersonCard,
    image: ImageCard,
    };

    export default function BoardCanvas({
    projectId,
    }: {
    projectId: string;
    }) {
    const [projectName, setProjectName] = useState("Project board");
    const [nodes, setNodes] = useState<BoardFlowNode[]>([]);
    const [edges, setEdges] = useState<Edge[]>([]);
    const [people, setPeople] = useState<Person[]>([]);
    const [assets, setAssets] = useState<Asset[]>([]);

    const [search, setSearch] = useState("");
    const [imageSearch, setImageSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [addingPerson, setAddingPerson] = useState<string | null>(null);
    const [addingAsset, setAddingAsset] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
const [uploadingAvatarId, setUploadingAvatarId] = useState<string | null>(null);
    const [error, setError] = useState("");

    const fileInputRef = useRef<HTMLInputElement>(null);

    const boardUrl = `/api/projects/${projectId}/board`;
    const nodesUrl = `${boardUrl}/nodes`;
    const edgesUrl = `${boardUrl}/edges`;
    const assetsUrl = `/api/projects/${projectId}/assets`;
    const boardAssetsUrl = `${boardUrl}/assets`;
const [editingEdgeId, setEditingEdgeId] = useState<string | null>(null);
const [deletingEdgeId, setDeletingEdgeId] = useState<string | null>(null);
const [editingEdgeLabel, setEditingEdgeLabel] = useState("");
const [savingEdge, setSavingEdge] = useState(false);
const [activePanel, setActivePanel] = useState<
  "history" | "notes" | null
>(null);

const [revisions, setRevisions] = useState<BoardRevision[]>([]);
const [selectedRevision, setSelectedRevision] =
  useState<RevisionDetail | null>(null);

const [notes, setNotes] = useState<BoardNote[]>([]);

const [loadingHistory, setLoadingHistory] = useState(false);
const [loadingRevision, setLoadingRevision] = useState(false);
const [loadingNotes, setLoadingNotes] = useState(false);
const [restoringRevision, setRestoringRevision] = useState(false);
const [savingNote, setSavingNote] = useState(false);

const [noteTitle, setNoteTitle] = useState("");
const [noteBody, setNoteBody] = useState("");
const [noteRevisionId, setNoteRevisionId] = useState("");
    const saveImagePlacement = useCallback(
        async (
        placementId: string,
        values: {
            positionX: number;
            positionY: number;
            width?: number;
            height?: number;
        },
        ) => {
        const response = await fetch(boardAssetsUrl, {
            method: "PATCH",
            headers: {
            "Content-Type": "application/json",
            },
            body: JSON.stringify({
            placementId,
            ...values,
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
            result.error || "Failed to save image placement.",
            );
        }
        },
        [boardAssetsUrl],
    );
    //Upload a profile picture for a person.
async function uploadPersonAvatar(
  event: React.ChangeEvent<HTMLInputElement>,
  personId: string,
) {
  const file = event.target.files?.[0];

  if (!file) return;

  try {
    setUploadingAvatarId(personId);
    setError("");

    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `/api/people/${encodeURIComponent(personId)}/avatar`,
      {
        method: "POST",
        body: formData,
      },
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Failed to upload profile picture.",
      );
    }

    await Promise.all([loadPeople(), loadBoard()]);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to upload profile picture.",
    );
  } finally {
    setUploadingAvatarId(null);
    event.target.value = "";
  }
}
    const loadBoard = useCallback(async () => {
        const response = await fetch(boardUrl, {
        cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
        throw new Error(
            result.error || "Failed to load project board.",
        );
        }

        const data = result as BoardResponse;

        setProjectName(data.project.name);

        const mappedPeople: PersonFlowNode[] = data.board.nodes
        .filter(
            (node) =>
            node.type === "PERSON" && node.person !== null,
        )
        .map((node) => ({
            id: node.id,
            type: "person",
            position: {
            x: node.positionX,
            y: node.positionY,
            },
            data: {
            person: node.person!,
            },
        }));

        const mappedImages: ImageFlowNode[] =
        data.board.assetPlacements.map((placement) => ({
            id: placement.id,
            type: "image",
            position: {
            x: placement.positionX,
            y: placement.positionY,
            },
            style: {
            width: placement.width || 280,
            height: placement.height || 220,
            },
            zIndex: placement.zIndex,
            data: {
            placementId: placement.id,
            assetId: placement.assetId,
            originalName: placement.asset.originalName,
            downloadUrl: placement.asset.downloadUrl,
            caption: placement.caption || placement.asset.caption,
            onResizeEnd: (width, height) => {
                saveImagePlacement(placement.id, {
                positionX: placement.positionX,
                positionY: placement.positionY,
                width,
                height,
                }).catch((err) => {
                setError(
                    err instanceof Error
                    ? err.message
                    : "Failed to save image dimensions.",
                );
                });
            },
            },
        }));

        const mappedEdges: Edge[] = data.board.edges.map((edge) => ({
        id: edge.id,
        source: edge.sourceNodeId,
        target: edge.targetNodeId,
        type:
            edge.lineType === "STRAIGHT"
            ? "straight"
            : edge.lineType === "STEP"
                ? "step"
                : edge.lineType === "SMOOTH_STEP"
                ? "smoothstep"
                : "default",
  label:
  edge.label ||
  edge.relationship?.label ||
  edge.relationship?.type ||
  "RELATED_TO",
        animated: false,
        style: {
            stroke: "#f97316",
            strokeWidth: 2,
        },
        labelStyle: {
            fill: "#4b5563",
            fontSize: 11,
            fontWeight: 600,
        },
        labelBgStyle: {
            fill: "#ffffff",
            fillOpacity: 0.9,
        },
        }));

        setNodes([...mappedPeople, ...mappedImages]);
        setEdges(mappedEdges);
    }, [boardUrl, saveImagePlacement]);

    const loadPeople = useCallback(async () => {
        const response = await fetch("/api/people", {
        cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
        throw new Error(result.error || "Failed to load people.");
        }

        setPeople(result.people || []);
    }, []);

    const loadAssets = useCallback(async () => {
        const response = await fetch(assetsUrl, {
        cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
        throw new Error(
            result.error || "Failed to load image library.",
        );
        }

        setAssets((result as AssetsResponse).assets || []);
    }, [assetsUrl]);

    useEffect(() => {
        let active = true;

        async function initialize() {
        try {
            setLoading(true);
            setError("");

            await Promise.all([
            loadBoard(),
            loadPeople(),
            loadAssets(),
            ]);
        } catch (err) {
            if (active) {
            setError(
                err instanceof Error
                ? err.message
                : "Something went wrong.",
            );
            }
        } finally {
            if (active) {
            setLoading(false);
            }
        }
        }

        initialize();

        return () => {
        active = false;
        };
    }, [loadBoard, loadPeople, loadAssets]);

    const onNodesChange = useCallback(
        (changes: NodeChange[]) => {
        setNodes((current) =>
            applyNodeChanges(changes, current) as BoardFlowNode[],
        );
        },
        [],
    );

    const onEdgesChange = useCallback(
        (changes: EdgeChange[]) => {
        setEdges((current) =>
            applyEdgeChanges(changes, current),
        );
        },
        [],
    );

    const onNodeDragStop = useCallback(
        async (
        _event: MouseEvent | TouchEvent,
        node: BoardFlowNode,
        ) => {
        try {
            if (node.type === "image") {
            const imageNode = node as ImageFlowNode;

            await saveImagePlacement(
                imageNode.data.placementId,
                {
                positionX: node.position.x,
                positionY: node.position.y,
                },
            );

            return;
            }

            const response = await fetch(nodesUrl, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                nodeId: node.id,
                positionX: node.position.x,
                positionY: node.position.y,
            }),
            });

            const result = await response.json();

            if (!response.ok) {
            throw new Error(
                result.error || "Failed to save card position.",
            );
            }
        } catch (err) {
            setError(
            err instanceof Error
                ? err.message
                : "Failed to save board position.",
            );
        }
        },
        [nodesUrl, saveImagePlacement],
    );
const onEdgeClick = useCallback(
  (_event: React.MouseEvent, edge: Edge) => {
    setEditingEdgeId(edge.id);
    setEditingEdgeLabel(String(edge.label || ""));
  },
  [],
);
const deleteEdge = useCallback(
  async (edgeId: string) => {
    try {
      setDeletingEdgeId(edgeId);
      setError("");

      const response = await fetch(
        `${edgesUrl}?edgeId=${encodeURIComponent(edgeId)}`,
        {
          method: "DELETE",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Failed to delete relationship.",
        );
      }

      setEdges((current) =>
        current.filter((edge) => edge.id !== edgeId),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete relationship.",
      );
    } finally {
      setDeletingEdgeId(null);
    }
  },
  [edgesUrl],
);
const saveEdgeLabel = useCallback(async () => {
  if (!editingEdgeId) return;

  try {
    setSavingEdge(true);
    setError("");

    const response = await fetch(edgesUrl, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        edgeId: editingEdgeId,
        label: editingEdgeLabel.trim(),
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Failed to update relationship label.",
      );
    }

    setEdges((current) =>
      current.map((edge) =>
        edge.id === editingEdgeId
          ? {
              ...edge,
              label: editingEdgeLabel.trim() || "RELATED_TO",
            }
          : edge,
      ),
    );

    setEditingEdgeId(null);
    setEditingEdgeLabel("");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to update relationship label.",
    );
  } finally {
    setSavingEdge(false);
  }
}, [editingEdgeId, editingEdgeLabel, edgesUrl]);

const historyUrl = `${boardUrl}/history`;
const notesUrl = `${boardUrl}/notes`;

const loadHistory = useCallback(async () => {
  try {
    setLoadingHistory(true);

    const response = await fetch(historyUrl, {
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to load history.");
    }

    setRevisions(result.revisions || []);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to load board history.",
    );
  } finally {
    setLoadingHistory(false);
  }
}, [historyUrl]);

const loadNotes = useCallback(async () => {
  try {
    setLoadingNotes(true);

    const response = await fetch(notesUrl, {
      cache: "no-store",
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Failed to load notes.");
    }

    setNotes(result.notes || []);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to load board notes.",
    );
  } finally {
    setLoadingNotes(false);
  }
}, [notesUrl]);

const openRevision = useCallback(
  async (revisionId: string) => {
    try {
      setLoadingRevision(true);

      const response = await fetch(
        `${historyUrl}/${encodeURIComponent(revisionId)}`,
        { cache: "no-store" },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Failed to load revision.",
        );
      }

      setSelectedRevision(result.revision);
      setNoteRevisionId(revisionId);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load revision.",
      );
    } finally {
      setLoadingRevision(false);
    }
  },
  [historyUrl],
);

const restoreRevision = useCallback(async () => {
  if (!selectedRevision || restoringRevision) return;

  const confirmed = window.confirm(
    `Restore board to revision ${selectedRevision.version}? Your current board will be saved as part of the new history.`,
  );

  if (!confirmed) return;

  try {
    setRestoringRevision(true);
    setError("");

    const response = await fetch(
      `${historyUrl}/${encodeURIComponent(selectedRevision.id)}/restore`,
      { method: "POST" },
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Failed to restore board.",
      );
    }

    await Promise.all([
      loadBoard(),
      loadHistory(),
      loadNotes(),
    ]);

    setSelectedRevision(null);
    setNoteRevisionId("");

    setError("");
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to restore board.",
    );
  } finally {
    setRestoringRevision(false);
  }
}, [
  selectedRevision,
  restoringRevision,
  historyUrl,
  loadBoard,
  loadHistory,
  loadNotes,
]);

const saveNote = useCallback(async () => {
  if (!noteBody.trim() || savingNote) return;

  try {
    setSavingNote(true);
    setError("");

    const response = await fetch(notesUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: noteTitle.trim() || null,
        body: noteBody.trim(),
        revisionId: noteRevisionId || null,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Failed to save note.",
      );
    }

    setNoteTitle("");
    setNoteBody("");

    await Promise.all([
      loadNotes(),
      loadHistory(),
    ]);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to save note.",
    );
  } finally {
    setSavingNote(false);
  }
}, [
  noteTitle,
  noteBody,
  noteRevisionId,
  savingNote,
  notesUrl,
  loadNotes,
  loadHistory,
]);

    const onConnect: OnConnect = useCallback(
        async (connection: Connection) => {
        if (!connection.source || !connection.target) return;

        try {
            const response = await fetch(edgesUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                sourceNodeId: connection.source,
                targetNodeId: connection.target,
                type: "RELATED_TO",
            }),
            });

            const result = await response.json();

            if (!response.ok) {
            throw new Error(
                result.error || "Failed to create connection.",
            );
            }

            await loadBoard();
        } catch (err) {
            setError(
            err instanceof Error
                ? err.message
                : "Failed to create connection.",
            );
        }
        },
        [edgesUrl, loadBoard],
    );

    const onEdgesDelete = useCallback(
        async (deletedEdges: Edge[]) => {
        for (const edge of deletedEdges) {
            try {
            const response = await fetch(
                `${edgesUrl}?edgeId=${encodeURIComponent(edge.id)}`,
                { method: "DELETE" },
            );

            if (!response.ok) {
                const result = await response.json();
                throw new Error(
                result.error || "Failed to remove connection.",
                );
            }
            } catch (err) {
            setError(
                err instanceof Error
                ? err.message
                : "Failed to remove connection.",
            );
            }
        }
        },
        [edgesUrl],
    );

    const onNodesDelete = useCallback(
        async (deletedNodes: Node[]) => {
        for (const node of deletedNodes) {
            try {
            if (node.type === "image") {
                const imageNode = node as ImageFlowNode;

                const response = await fetch(
                `${boardAssetsUrl}?placementId=${encodeURIComponent(
                    imageNode.data.placementId,
                )}`,
                { method: "DELETE" },
                );

                const result = await response.json();

                if (!response.ok) {
                throw new Error(
                    result.error || "Failed to remove image from board.",
                );
                }
            } else {
                const response = await fetch(
                `${nodesUrl}?nodeId=${encodeURIComponent(node.id)}`,
                { method: "DELETE" },
                );

                const result = await response.json();

                if (!response.ok) {
                throw new Error(
                    result.error || "Failed to remove person from board.",
                );
                }
            }
            } catch (err) {
            setError(
                err instanceof Error
                ? err.message
                : "Failed to remove board item.",
            );

            await loadBoard();
            }
        }
        },
        [boardAssetsUrl, nodesUrl, loadBoard],
    );

    async function addPerson(person: Person) {
        try {
        setAddingPerson(person.id);
        setError("");

        const personCount = nodes.filter(
            (node) => node.type === "person",
        ).length;

        const response = await fetch(nodesUrl, {
            method: "POST",
            headers: {
            "Content-Type": "application/json",
            },
            body: JSON.stringify({
            personId: person.id,
            positionX: 120 + personCount * 35,
            positionY: 100 + personCount * 25,
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
            result.error || "Failed to add person.",
            );
        }

        await loadBoard();
        } catch (err) {
        setError(
            err instanceof Error
            ? err.message
            : "Failed to add person.",
        );
        } finally {
        setAddingPerson(null);
        }
    }

    async function addAsset(asset: Asset) {
        try {
        setAddingAsset(asset.id);
        setError("");

        const imageCount = nodes.filter(
            (node) => node.type === "image",
        ).length;

        const response = await fetch(boardAssetsUrl, {
            method: "POST",
            headers: {
            "Content-Type": "application/json",
            },
            body: JSON.stringify({
            assetId: asset.id,
            positionX: 180 + imageCount * 35,
            positionY: 160 + imageCount * 30,
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
            result.error || "Failed to add image to board.",
            );
        }

        await loadBoard();
        } catch (err) {
        setError(
            err instanceof Error
            ? err.message
            : "Failed to add image to board.",
        );
        } finally {
        setAddingAsset(null);
        }
    }

    async function uploadImage(
        event: React.ChangeEvent<HTMLInputElement>,
    ) {
        const file = event.target.files?.[0];

        if (!file) return;

        try {
        setUploading(true);
        setError("");

        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch(assetsUrl, {
            method: "POST",
            body: formData,
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
            result.error || "Failed to upload image.",
            );
        }

        await loadAssets();

        if (result.asset?.id) {
            await addAsset(result.asset as Asset);
        }
        } catch (err) {
        setError(
            err instanceof Error
            ? err.message
            : "Failed to upload image.",
        );
        } finally {
        setUploading(false);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
        }
    }

    const boardPersonIds = useMemo(
        () =>
        new Set(
            nodes
            .filter(
                (node): node is PersonFlowNode =>
                node.type === "person",
            )
            .map((node) => node.data.person.id),
        ),
        [nodes],
    );

    const placedAssetIds = useMemo(
        () =>
        new Set(
            nodes
            .filter(
                (node): node is ImageFlowNode =>
                node.type === "image",
            )
            .map((node) => node.data.assetId),
        ),
        [nodes],
    );

    const availablePeople = useMemo(() => {
        const query = search.trim().toLowerCase();

        return people.filter((person) => {
        if (boardPersonIds.has(person.id)) return false;

        const department =
            typeof person.department === "string"
            ? person.department
            : person.department?.name || "";

        return (
            !query ||
            person.name.toLowerCase().includes(query) ||
            (person.role || "").toLowerCase().includes(query) ||
            (person.jobTitle || "").toLowerCase().includes(query) ||
            department.toLowerCase().includes(query)
        );
        });
    }, [people, boardPersonIds, search]);

    const availableAssets = useMemo(() => {
        const query = imageSearch.trim().toLowerCase();

        return assets.filter((asset) => {
        if (placedAssetIds.has(asset.id)) return false;

        return (
            !query ||
            asset.originalName.toLowerCase().includes(query) ||
            (asset.caption || "").toLowerCase().includes(query)
        );
        });
    }, [assets, placedAssetIds, imageSearch]);

    const personCount = nodes.filter(
        (node) => node.type === "person",
    ).length;

    const imageCount = nodes.filter(
        (node) => node.type === "image",
    ).length;

    if (loading) {
        return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50">
            <Loader2
            className="animate-spin text-orange-500"
            size={30}
            />
        </div>
        );
    }

    return (
        <main className="flex h-screen flex-col overflow-hidden bg-gray-50 text-gray-900">
        <header className="z-10 flex h-[72px] shrink-0 items-center justify-between border-b border-gray-200 bg-white px-6">
            <div className="flex items-center gap-4">
            <Link
                href="/projects"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50"
            >
                <ArrowLeft size={17} />
            </Link>

            <div>
                <div className="flex items-center gap-2">
                <Network size={17} className="text-orange-500" />
                <h1 className="text-base font-bold">
                    {projectName}
                </h1>
                </div>

                <p className="text-xs text-gray-500">
                Investigation board
                </p>
            </div>
            </div>

          <div className="flex items-center gap-3">
  <button
    type="button"
    onClick={() => {
      setActivePanel(
        activePanel === "history" ? null : "history",
      );
      loadHistory();
    }}
    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
      activePanel === "history"
        ? "border-orange-300 bg-orange-50 text-orange-700"
        : "border-gray-200 text-gray-600 hover:bg-gray-50"
    }`}
  >
    <History size={15} />
    History
  </button>

  <button
    type="button"
    onClick={() => {
      setActivePanel(
        activePanel === "notes" ? null : "notes",
      );
      loadNotes();
      loadHistory();
    }}
    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
      activePanel === "notes"
        ? "border-orange-300 bg-orange-50 text-orange-700"
        : "border-gray-200 text-gray-600 hover:bg-gray-50"
    }`}
  >
    <StickyNote size={15} />
    Notes
  </button>

  <div className="flex items-center gap-2 text-xs text-gray-500">
    <span className="h-2 w-2 rounded-full bg-green-500" />
    Changes save automatically
  </div>
</div>
        </header>

        {error && (
            <div className="z-10 flex items-center justify-between border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-700">
            <span>{error}</span>

            <button
                onClick={() => setError("")}
                className="ml-3 font-semibold underline"
            >
                Dismiss
            </button>
            </div>
        )}

        <div className="flex min-h-0 flex-1">
            <aside className="z-10 flex w-[310px] shrink-0 flex-col border-r border-gray-200 bg-white">
            <div className="border-b border-gray-100 p-5">
                <div className="mb-1 flex items-center gap-2">
                <Users
                    size={17}
                    className="text-orange-500"
                />

                <h2 className="text-sm font-bold">People</h2>

                <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {personCount} on board
                </span>
                </div>

                <p className="text-xs text-gray-500">
                Add people to this project board.
                </p>
                <Link
    href="/people/new"
    className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 text-sm font-medium text-white transition hover:bg-orange-600"
  >
    <Plus size={16} />
    Add person
  </Link>


                <div className="relative mt-4">
                <Search
                    size={15}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                    value={search}
                    onChange={(event) =>
                    setSearch(event.target.value)
                    }
                    placeholder="Search people..."
                    className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                />
                </div>
            </div>
             

            <div className="max-h-[38%] space-y-2 overflow-y-auto border-b border-gray-200 p-3">
                {availablePeople.length === 0 ? (
                <div className="px-3 py-8 text-center">
                    <Users
                    className="mx-auto mb-3 text-gray-300"
                    size={28}
                    />

                    <p className="text-sm font-medium text-gray-700">
                    {people.length === 0
                        ? "No people created yet"
                        : "No available people"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                    {people.length === 0
                        ? "Create people first, then add them here."
                        : "Everyone matching your search is already on the board."}
                    </p>
                </div>
                ) : (
                availablePeople.map((person) => (
                    <div
                    key={person.id}
                    className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 transition hover:border-orange-200 hover:bg-orange-50/40"
                    >
                    <div className="group relative h-10 w-10 shrink-0">
  <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-orange-100 text-xs font-bold text-orange-700">
    {person.avatarUrl ? (
      <img
        src={person.avatarUrl}
        alt={person.name}
        className="h-full w-full object-cover"
      />
    ) : (
      person.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
    )}
  </div>

  <label
    htmlFor={`avatar-${person.id}`}
    title="Upload profile picture"
    className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-lg bg-black/50 text-white opacity-0 transition group-hover:opacity-100"
  >
    {uploadingAvatarId === person.id ? (
      <Loader2 size={15} className="animate-spin" />
    ) : (
      <Camera size={15} />
    )}
  </label>

  <input
    id={`avatar-${person.id}`}
    type="file"
    accept="image/jpeg,image/png,image/webp"
    className="hidden"
    disabled={uploadingAvatarId === person.id}
    onChange={(event) =>
      uploadPersonAvatar(event, person.id)
    }
  />
</div>

                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                        {person.name}
                        </p>

                        <p className="truncate text-xs text-gray-500">
                        {person.role ||
                            person.jobTitle ||
                            "No job title"}
                        </p>
                    </div>

                    <button
                        onClick={() => addPerson(person)}
                        disabled={addingPerson === person.id}
                        title="Add to board"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:border-orange-300 hover:bg-orange-100 hover:text-orange-600 disabled:opacity-50"
                    >
                        {addingPerson === person.id ? (
                        <Loader2
                            size={15}
                            className="animate-spin"
                        />
                        ) : (
                        <Plus size={16} />
                        )}
                    </button>
                    </div>
                ))
                )}
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
                <div className="border-b border-gray-100 p-5">
                <div className="mb-1 flex items-center gap-2">
                    <Images
                    size={17}
                    className="text-orange-500"
                    />

                    <h2 className="text-sm font-bold">
                    Image library
                    </h2>

                    <span className="ml-auto rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                    {assets.length}
                    </span>
                </div>

                <p className="text-xs text-gray-500">
                    Upload evidence or add existing images.
                </p>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={uploadImage}
                    className="hidden"
                />

                <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-500 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {uploading ? (
                    <Loader2
                        size={16}
                        className="animate-spin"
                    />
                    ) : (
                    <Upload size={16} />
                    )}

                    {uploading ? "Uploading image..." : "Upload image"}
                </button>

                <div className="relative mt-3">
                    <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                    value={imageSearch}
                    onChange={(event) =>
                        setImageSearch(event.target.value)
                    }
                    placeholder="Search image library..."
                    className="h-9 w-full rounded-lg border border-gray-200 bg-gray-50 pl-9 pr-3 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
                    />
                </div>
                </div>

                <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
                {availableAssets.length === 0 ? (
                    <div className="px-3 py-8 text-center">
                    <ImagePlus
                        className="mx-auto mb-3 text-gray-300"
                        size={28}
                    />

                    <p className="text-sm font-medium text-gray-700">
                        {assets.length === 0
                        ? "No images uploaded"
                        : "No available images"}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                        Upload an image to start building your visual evidence board.
                    </p>
                    </div>
                ) : (
                    availableAssets.map((asset) => (
                    <div
                        key={asset.id}
                        className="flex items-center gap-3 rounded-xl border border-gray-100 p-2 transition hover:border-orange-200 hover:bg-orange-50/40"
                    >
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                        <img
                            src={asset.downloadUrl}
                            alt={asset.originalName}
                            className="h-full w-full object-cover"
                        />
                        </div>

                        <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-gray-800">
                            {asset.originalName}
                        </p>

                        <p className="mt-1 text-[10px] text-gray-500">
                            {(asset.size / 1024).toFixed(0)} KB
                        </p>
                        </div>

                        <button
                        onClick={() => addAsset(asset)}
                        disabled={addingAsset === asset.id}
                        title="Add image to board"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:border-orange-300 hover:bg-orange-100 hover:text-orange-600 disabled:opacity-50"
                        >
                        {addingAsset === asset.id ? (
                            <Loader2
                            size={15}
                            className="animate-spin"
                            />
                        ) : (
                            <Plus size={16} />
                        )}
                        </button>
                    </div>
                    ))
                )}
                </div>
            </div>

            <div className="border-t border-gray-100 p-4">
                <p className="text-xs leading-5 text-gray-500">
                Select an image to resize it. Connect handles to create relationships.
                </p>
            </div>
            </aside>

            <section className="relative min-w-0 flex-1">

{activePanel && (
  <div className="absolute right-4 top-4 bottom-4 z-30 flex w-[390px] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl">
    {/* Panel header */}
    <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
      <div>
        <h2 className="text-sm font-bold text-gray-900">
          {activePanel === "history"
            ? "Board history"
            : "Board notes"}
        </h2>

        <p className="mt-1 text-xs text-gray-500">
          {activePanel === "history"
            ? "Review previous versions of this board."
            : "Record investigation details and observations."}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setActivePanel(null)}
        className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
      >
        <X size={17} />
      </button>
    </div>

    {/* HISTORY */}
    {activePanel === "history" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        {loadingHistory ? (
          <div className="flex justify-center py-12">
            <Loader2
              size={22}
              className="animate-spin text-orange-500"
            />
          </div>
        ) : revisions.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <History
              size={30}
              className="mx-auto mb-3 text-gray-300"
            />

            <p className="text-sm font-semibold text-gray-700">
              No history yet
            </p>

            <p className="mt-1 text-xs leading-5 text-gray-500">
              Board changes will appear here as revisions are recorded.
            </p>
          </div>
        ) : (
          <div className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500">
                REVISION TIMELINE
              </span>

              <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-600">
                {revisions.length} versions
              </span>
            </div>

            <div className="space-y-3">
              {revisions.map((revision) => (
                <button
                  type="button"
                  key={revision.id}
                  onClick={() => openRevision(revision.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selectedRevision?.id === revision.id
                      ? "border-orange-300 bg-orange-50"
                      : "border-gray-200 hover:border-orange-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-900">
                      Revision #{revision.version}
                    </span>

                    <span className="text-[10px] font-semibold text-orange-600">
                      {revision.notesCount} notes
                    </span>
                  </div>

                  <p className="mt-2 text-xs font-semibold text-gray-700">
                    {revision.title || "Board update"}
                  </p>

                  {revision.summary && (
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                      {revision.summary}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-gray-400">
                    <span>
                      {revision.createdBy?.name ||
                        revision.createdBy?.email ||
                        "Unknown author"}
                    </span>

                    <span>
                      {new Date(
                        revision.createdAt,
                      ).toLocaleString()}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Selected revision details */}
        {selectedRevision && (
          <div className="border-t border-gray-200 bg-gray-50 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                Revision #{selectedRevision.version}
              </h3>

              <button
                type="button"
                onClick={() => setSelectedRevision(null)}
                className="text-xs font-medium text-gray-500 hover:text-gray-800"
              >
                Close
              </button>
            </div>

            {loadingRevision ? (
              <Loader2
                size={18}
                className="animate-spin text-orange-500"
              />
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-gray-200 bg-white p-3">
                    <p className="text-lg font-bold text-gray-900">
                      {selectedRevision.snapshot.nodes.length}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      Nodes
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-200 bg-white p-3">
                    <p className="text-lg font-bold text-gray-900">
                      {selectedRevision.snapshot.edges.length}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      Connections
                    </p>
                  </div>

                  <div className="rounded-lg border border-gray-200 bg-white p-3">
                    <p className="text-lg font-bold text-gray-900">
                      {selectedRevision.snapshot.assetPlacements.length}
                    </p>
                    <p className="text-[10px] text-gray-500">
                      Images
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-gray-500">
                  This revision is a historical snapshot. Restoring it
                  replaces the current board layout and creates a new
                  history entry.
                </p>

                <button
                  type="button"
                  onClick={restoreRevision}
                  disabled={restoringRevision}
                  className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-500 text-xs font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
                >
                  {restoringRevision ? (
                    <Loader2
                      size={14}
                      className="animate-spin"
                    />
                  ) : (
                    <RotateCcw size={14} />
                  )}

                  {restoringRevision
                    ? "Restoring board..."
                    : "Restore this revision"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActivePanel("notes");
                    setNoteRevisionId(selectedRevision.id);
                    loadNotes();
                  }}
                  className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  <MessageSquare size={14} />
                  Add note to this revision
                </button>
              </>
            )}
          </div>
        )}
      </div>
    )}

    {/* NOTES */}
    {activePanel === "notes" && (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-gray-100 p-4">
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Note title
          </label>

          <input
            value={noteTitle}
            onChange={(event) =>
              setNoteTitle(event.target.value)
            }
            maxLength={150}
            placeholder="e.g. Investigation observations"
            className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />

          <label className="mb-1 mt-3 block text-xs font-semibold text-gray-600">
            Attach to revision
          </label>

          <select
            value={noteRevisionId}
            onChange={(event) =>
              setNoteRevisionId(event.target.value)
            }
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-xs outline-none focus:border-orange-400"
          >
            <option value="">
              General board note
            </option>

            {revisions.map((revision) => (
              <option
                key={revision.id}
                value={revision.id}
              >
                Revision #{revision.version}
              </option>
            ))}
          </select>

          <label className="mb-1 mt-3 block text-xs font-semibold text-gray-600">
            Note
          </label>

          <textarea
            value={noteBody}
            onChange={(event) =>
              setNoteBody(event.target.value)
            }
            rows={4}
            maxLength={10000}
            placeholder="Write your observations, decisions, or important project details..."
            className="w-full resize-none rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
          />

          <button
            type="button"
            onClick={saveNote}
            disabled={!noteBody.trim() || savingNote}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-orange-500 text-xs font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingNote ? (
              <Loader2
                size={14}
                className="animate-spin"
              />
            ) : (
              <Save size={14} />
            )}

            Save note
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-gray-700">
              Saved notes
            </h3>

            <span className="text-[10px] text-gray-400">
              {notes.length} notes
            </span>
          </div>

          {loadingNotes ? (
            <div className="flex justify-center py-8">
              <Loader2
                size={20}
                className="animate-spin text-orange-500"
              />
            </div>
          ) : notes.length === 0 ? (
            <div className="py-10 text-center">
              <StickyNote
                size={28}
                className="mx-auto mb-3 text-gray-300"
              />

              <p className="text-sm font-semibold text-gray-700">
                No notes yet
              </p>

              <p className="mt-1 text-xs text-gray-500">
                Your saved board notes will appear here.
              </p>
            </div>
          ) : (
            notes.map((note) => (
              <article
                key={note.id}
                className="rounded-xl border border-gray-200 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-bold text-gray-900">
                    {note.title || "Untitled note"}
                  </h4>

                  <span className="shrink-0 rounded-md bg-gray-100 px-2 py-1 text-[9px] font-semibold text-gray-500">
                    {note.revisionId
                      ? `Revision #${
                          revisions.find(
                            (revision) =>
                              revision.id === note.revisionId,
                          )?.version ?? "?"
                        }`
                      : "General"}
                  </span>
                </div>

                <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-gray-600">
                  {note.body}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-3 text-[10px] text-gray-400">
                  <span>
                    {note.author?.name ||
                      note.author?.email ||
                      "Unknown author"}
                  </span>

                  <span>
                    {new Date(note.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    )}
  </div>
)}

            <div className="absolute left-5 top-5 z-10 rounded-lg border border-gray-200 bg-white/95 px-3 py-2 shadow-sm">
                <p className="text-xs font-semibold text-gray-700">
                Project relationship map
                </p>

                <p className="mt-0.5 text-[11px] text-gray-500">
                {personCount} people · {edges.length} connections · {imageCount} images
                </p>
            </div>
            {editingEdgeId && (
  <div className="absolute right-5 top-5 z-20 w-[300px] rounded-xl border border-gray-200 bg-white p-4 shadow-xl">
    <div className="mb-3 flex items-center justify-between">
      <h3 className="text-sm font-bold text-gray-900">
        Edit relationship
      </h3>

      <button
        type="button"
        onClick={() => {
          setDeletingEdgeId(null);
          
        }}
        className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        title="Close editor"
      >
        <X size={16} />
      </button>
    </div>

    <label className="mb-1.5 block text-xs font-medium text-gray-600">
      Relationship label
    </label>

    <input
      autoFocus
      value={editingEdgeLabel}
      onChange={(event) =>
        setEditingEdgeLabel(event.target.value)
      }
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          saveEdgeLabel();
        }

        if (event.key === "Escape") {
          setEditingEdgeId(null);
          setEditingEdgeLabel("");
        }
      }}
      maxLength={100}
      placeholder="e.g. Reports to"
      className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
    />

    <p className="mt-1 text-[11px] text-gray-400">
      Maximum 100 characters.
    </p>

    <div className="mt-4 flex justify-end gap-2">
   <button
  type="button"
  onClick={async () => {
    if (!editingEdgeId) return;

    await deleteEdge(editingEdgeId);

    setEditingEdgeId(null);
    setEditingEdgeLabel("");
  }}
  disabled={deletingEdgeId === editingEdgeId}
  className="rounded-lg border border-red-200 bg-red-500 px-3 py-2 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-60"
>
  {deletingEdgeId === editingEdgeId ? (
    <Loader2 size={13} className="animate-spin" />
  ) : (
    "Delete"
  )}
</button>
      <button
        type="button"
        onClick={() => {
          setEditingEdgeId(null);
          setEditingEdgeLabel("");
        }}
        disabled={savingEdge}
        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
      >
        Cancel
      </button>

      <button
        type="button"
        onClick={saveEdgeLabel}
        disabled={savingEdge}
        className="flex items-center gap-2 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
      >
        {savingEdge && (
          <Loader2 size={13} className="animate-spin" />
        )}
        Save label
      </button>
    </div>
  </div>
)}

            <ReactFlow
            onEdgeClick={onEdgeClick}
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeDragStop={onNodeDragStop}
                onNodesDelete={onNodesDelete}
                onConnect={onConnect}
                onEdgesDelete={onEdgesDelete}
                fitView
                fitViewOptions={{ padding: 0.25 }}
                deleteKeyCode={["Backspace", "Delete"]}
                connectionLineStyle={{
                stroke: "#f97316",
                strokeWidth: 2,
                }}
                defaultEdgeOptions={{
                type: "default",
                style: {
                    stroke: "#f97316",
                    strokeWidth: 2,
                },
                }}
                className="bg-[#f8f9fb]"
            >
                <Background
                color="#d1d5db"
                gap={22}
                size={1}
                />

                <Controls />

                <MiniMap
                nodeColor={(node) =>
                    node.type === "image"
                    ? "#64748b"
                    : "#fb923c"
                }
                maskColor="rgba(243, 244, 246, 0.7)"
                className="!border !border-gray-200 !bg-white"
                />
            </ReactFlow>

            {nodes.length === 0 && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
                    <Network size={26} />
                    </div>

                    <h2 className="text-base font-bold text-gray-900">
                    Your board starts here
                    </h2>

                    <p className="mt-2 max-w-xs text-sm leading-6 text-gray-500">
                    Choose people from the left panel or upload images to start building your project investigation board.
                    </p>
                </div>
                </div>
            )}
            </section>
        </div>
        </main>
    );
    }
