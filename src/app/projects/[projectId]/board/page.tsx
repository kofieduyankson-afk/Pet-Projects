
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import BoardCanvas from "@/components/board/BoardCanvas";


type PageProps = {
  params: Promise<{ projectId: string }>;
};

async function ProjectBoardContent({ params }: PageProps) {
  const { projectId } = await params;

  return <BoardCanvas projectId={projectId} />;
}

function BoardLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-3">
        <Loader2
          size={30}
          className="animate-spin text-orange-500"
        />
        <p className="text-sm text-gray-500">
          Loading project board...
        </p>
      </div>
    </div>
  );
}

export default function ProjectBoardPage({ params }: PageProps) {
  return (
    <Suspense fallback={<BoardLoading />}>
      <ProjectBoardContent params={params} />
    </Suspense>
  );
}
