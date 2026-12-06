import { Link } from "@tanstack/react-router";
import {
  FileText,
  Folder,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { DragEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menu";
import { cn } from "@/lib/cn";

export type KnowledgeFolderItem = {
  id: string;
  baseId: string;
  parentId: string | null;
  name: string;
  position: number;
};

export type KnowledgeDocumentItem = {
  id: string;
  baseId: string;
  folderId: string | null;
  title: string;
  tags: string[];
  position: number;
  updatedAt: string;
  shareToken: string | null;
};

export type KnowledgeReorderPayload = {
  folders: { id: string; parentId: string | null; position: number }[];
  documents: { id: string; folderId: string | null; position: number }[];
};

type DragItem = { type: "folder" | "document"; id: string };
type DropTarget =
  | { type: "folder"; id: string; mode: "before" | "inside" }
  | { type: "document"; id: string }
  | { type: "root" };

type TreeDnd = {
  enabled: boolean;
  dragItem: DragItem | null;
  dropTarget: DropTarget | null;
  onDragStart: (event: DragEvent, item: DragItem) => void;
  onDragEnd: () => void;
  onDragOverFolder: (event: DragEvent, folderId: string) => void;
  onDragOverDocument: (event: DragEvent, documentId: string) => void;
  onDropOnFolder: (event: DragEvent, folderId: string) => void;
  onDropOnDocument: (event: DragEvent, documentId: string) => void;
};

type KnowledgeFolderTreeProps = {
  workspaceId: string;
  folders: KnowledgeFolderItem[];
  documents: KnowledgeDocumentItem[];
  selectedDocumentId?: string;
  canCreate: boolean;
  canManage: boolean;
  onCreateDocument: (folderId?: string | null) => void;
  onRenameFolder: (folder: KnowledgeFolderItem) => void;
  onDeleteFolder: (folder: KnowledgeFolderItem) => void;
  onReorder: (payload: KnowledgeReorderPayload) => void;
};

function documentLinkProps(
  workspaceId: string,
  baseId: string,
  documentId: string,
) {
  return {
    to: "/dashboard/workspace/$workspaceId/knowledge/$baseId/$documentId" as const,
    params: { workspaceId, baseId, documentId },
  };
}

function isDescendantOf(
  folders: KnowledgeFolderItem[],
  candidateId: string | null,
  ancestorId: string,
) {
  let cursor = candidateId;
  const seen = new Set<string>();

  while (cursor) {
    if (cursor === ancestorId) return true;
    if (seen.has(cursor)) return false;
    seen.add(cursor);
    cursor = folders.find((folder) => folder.id === cursor)?.parentId ?? null;
  }

  return false;
}

function DocumentRow({
  document,
  workspaceId,
  selectedDocumentId,
  depth,
  dnd,
}: {
  document: KnowledgeDocumentItem;
  workspaceId: string;
  selectedDocumentId?: string;
  depth: number;
  dnd: TreeDnd;
}) {
  const active = document.id === selectedDocumentId;
  const dragging =
    dnd.dragItem?.type === "document" && dnd.dragItem.id === document.id;
  const isDropTarget =
    dnd.dropTarget?.type === "document" && dnd.dropTarget.id === document.id;

  return (
    <li>
      <Link
        {...documentLinkProps(workspaceId, document.baseId, document.id)}
        draggable={dnd.enabled}
        onDragStart={(event) =>
          dnd.onDragStart(event, { type: "document", id: document.id })
        }
        onDragEnd={dnd.onDragEnd}
        onDragOver={(event) => dnd.onDragOverDocument(event, document.id)}
        onDrop={(event) => dnd.onDropOnDocument(event, document.id)}
        style={{ paddingLeft: depth * 10 + 20 }}
        className={cn(
          "flex items-center gap-1.5 rounded-md py-1 pr-1.5 text-sm",
          active
            ? "bg-accent font-medium text-accent-foreground"
            : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
          isDropTarget && "border-primary border-t-2",
          dragging && "opacity-50",
        )}
      >
        <FileText className="size-3.5 shrink-0" />
        <span className="truncate">{document.title}</span>
      </Link>
    </li>
  );
}

function FolderNode({
  folder,
  folders,
  documents,
  depth,
  workspaceId,
  selectedDocumentId,
  canCreate,
  canManage,
  onCreateDocument,
  onRenameFolder,
  onDeleteFolder,
  dnd,
}: {
  folder: KnowledgeFolderItem;
  folders: KnowledgeFolderItem[];
  documents: KnowledgeDocumentItem[];
  depth: number;
  workspaceId: string;
  selectedDocumentId?: string;
  canCreate: boolean;
  canManage: boolean;
  onCreateDocument: (folderId?: string | null) => void;
  onRenameFolder: (folder: KnowledgeFolderItem) => void;
  onDeleteFolder: (folder: KnowledgeFolderItem) => void;
  dnd: TreeDnd;
}) {
  const { t } = useTranslation();
  const childFolders = folders.filter((item) => item.parentId === folder.id);
  const childDocuments = documents.filter(
    (document) => document.folderId === folder.id,
  );

  const dragging =
    dnd.dragItem?.type === "folder" && dnd.dragItem.id === folder.id;
  const dropMode =
    dnd.dropTarget?.type === "folder" && dnd.dropTarget.id === folder.id
      ? dnd.dropTarget.mode
      : null;

  return (
    <li>
      <div
        draggable={dnd.enabled}
        onDragStart={(event) =>
          dnd.onDragStart(event, { type: "folder", id: folder.id })
        }
        onDragEnd={dnd.onDragEnd}
        onDragOver={(event) => dnd.onDragOverFolder(event, folder.id)}
        onDrop={(event) => dnd.onDropOnFolder(event, folder.id)}
        className={cn(
          "group flex items-center gap-1 rounded-md pr-1 hover:bg-accent/40",
          dropMode === "inside" && "bg-accent",
          dropMode === "before" && "border-primary border-t-2",
          dragging && "opacity-50",
        )}
        style={{ paddingLeft: depth * 10 }}
      >
        {dnd.enabled ? (
          <GripVertical className="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
        ) : null}
        <span className="flex min-w-0 flex-1 items-center gap-1.5 px-1.5 py-1 text-sm">
          <Folder className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate font-medium">{folder.name}</span>
        </span>
        {canCreate ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
            aria-label={t("knowledge:tree.newDocument")}
            title={t("knowledge:tree.newDocument")}
            onClick={() => onCreateDocument(folder.id)}
          >
            <Plus className="size-3.5" />
          </Button>
        ) : null}
        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-6 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                aria-label={t("knowledge:tree.folderActions")}
              >
                <MoreHorizontal className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onRenameFolder(folder)}>
                <Pencil className="size-3.5" />
                {t("knowledge:tree.renameFolder")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDeleteFolder(folder)}
              >
                <Trash2 className="size-3.5" />
                {t("knowledge:tree.deleteFolder")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {childDocuments.length > 0 || childFolders.length > 0 ? (
        <ul>
          {childDocuments.map((document) => (
            <DocumentRow
              key={document.id}
              document={document}
              workspaceId={workspaceId}
              selectedDocumentId={selectedDocumentId}
              depth={depth + 1}
              dnd={dnd}
            />
          ))}
          {childFolders.map((child) => (
            <FolderNode
              key={child.id}
              folder={child}
              folders={folders}
              documents={documents}
              depth={depth + 1}
              workspaceId={workspaceId}
              selectedDocumentId={selectedDocumentId}
              canCreate={canCreate}
              canManage={canManage}
              onCreateDocument={onCreateDocument}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
              dnd={dnd}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export default function KnowledgeFolderTree({
  workspaceId,
  folders,
  documents,
  selectedDocumentId,
  canCreate,
  canManage,
  onCreateDocument,
  onRenameFolder,
  onDeleteFolder,
  onReorder,
}: KnowledgeFolderTreeProps) {
  const { t } = useTranslation();
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  const applyMove = (drag: DragItem, target: DropTarget) => {
    const nextFolders = folders.map((folder) => ({ ...folder }));
    const nextDocuments = documents.map((document) => ({ ...document }));

    if (drag.type === "folder") {
      const folder = nextFolders.find((item) => item.id === drag.id);
      if (!folder) return;

      let parentId: string | null = null;
      let beforeFolderId: string | null = null;

      if (target.type === "folder") {
        const targetFolder = nextFolders.find((item) => item.id === target.id);
        if (!targetFolder) return;
        if (target.mode === "inside") {
          parentId = targetFolder.id;
        } else {
          parentId = targetFolder.parentId;
          beforeFolderId = targetFolder.id;
        }
      } else if (target.type === "document") {
        const targetDocument = nextDocuments.find(
          (item) => item.id === target.id,
        );
        if (!targetDocument) return;
        parentId = targetDocument.folderId;
      }

      if (
        parentId === folder.id ||
        isDescendantOf(nextFolders, parentId, folder.id)
      ) {
        return;
      }

      folder.parentId = parentId;
      const siblings = nextFolders.filter(
        (item) => item.parentId === parentId && item.id !== folder.id,
      );
      const beforeIndex = beforeFolderId
        ? siblings.findIndex((item) => item.id === beforeFolderId)
        : -1;
      siblings.splice(
        beforeIndex === -1 ? siblings.length : beforeIndex,
        0,
        folder,
      );
      siblings.forEach((item, index) => {
        item.position = index;
      });
    } else {
      const document = nextDocuments.find((item) => item.id === drag.id);
      if (!document) return;

      let folderId: string | null = null;
      let beforeDocumentId: string | null = null;

      if (target.type === "folder") {
        const targetFolder = nextFolders.find((item) => item.id === target.id);
        if (!targetFolder) return;
        folderId =
          target.mode === "inside" ? targetFolder.id : targetFolder.parentId;
      } else if (target.type === "document") {
        const targetDocument = nextDocuments.find(
          (item) => item.id === target.id,
        );
        if (!targetDocument) return;
        folderId = targetDocument.folderId;
        beforeDocumentId = targetDocument.id;
      }

      document.folderId = folderId;
      const siblings = nextDocuments.filter(
        (item) => item.folderId === folderId && item.id !== document.id,
      );
      const beforeIndex = beforeDocumentId
        ? siblings.findIndex((item) => item.id === beforeDocumentId)
        : -1;
      siblings.splice(
        beforeIndex === -1 ? siblings.length : beforeIndex,
        0,
        document,
      );
      siblings.forEach((item, index) => {
        item.position = index;
      });
    }

    onReorder({
      folders: nextFolders.map(({ id, parentId, position }) => ({
        id,
        parentId,
        position,
      })),
      documents: nextDocuments.map(({ id, folderId, position }) => ({
        id,
        folderId,
        position,
      })),
    });
  };

  const finishDrag = () => {
    setDragItem(null);
    setDropTarget(null);
  };

  const dnd: TreeDnd = {
    enabled: canManage,
    dragItem,
    dropTarget,
    onDragStart: (event, item) => {
      if (!canManage) return;
      event.stopPropagation();
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", `${item.type}:${item.id}`);
      setDragItem(item);
    },
    onDragEnd: finishDrag,
    onDragOverFolder: (event, folderId) => {
      if (!dragItem || !canManage) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = event.currentTarget.getBoundingClientRect();
      const mode =
        event.clientY < rect.top + rect.height * 0.4 ? "before" : "inside";
      setDropTarget({ type: "folder", id: folderId, mode });
    },
    onDragOverDocument: (event, documentId) => {
      if (!dragItem || !canManage) return;
      event.preventDefault();
      event.stopPropagation();
      setDropTarget({ type: "document", id: documentId });
    },
    onDropOnFolder: (event, folderId) => {
      event.preventDefault();
      event.stopPropagation();
      if (!dragItem) return;
      const mode =
        dropTarget?.type === "folder" && dropTarget.id === folderId
          ? dropTarget.mode
          : "inside";
      applyMove(dragItem, { type: "folder", id: folderId, mode });
      finishDrag();
    },
    onDropOnDocument: (event, documentId) => {
      event.preventDefault();
      event.stopPropagation();
      if (!dragItem) return;
      applyMove(dragItem, { type: "document", id: documentId });
      finishDrag();
    },
  };

  const rootFolders = folders.filter((folder) => !folder.parentId);
  const rootDocuments = documents.filter((document) => !document.folderId);

  return (
    <>
      <ul className="space-y-0.5">
        {rootDocuments.map((document) => (
          <DocumentRow
            key={document.id}
            document={document}
            workspaceId={workspaceId}
            selectedDocumentId={selectedDocumentId}
            depth={0}
            dnd={dnd}
          />
        ))}
        {rootFolders.map((folder) => (
          <FolderNode
            key={folder.id}
            folder={folder}
            folders={folders}
            documents={documents}
            depth={0}
            workspaceId={workspaceId}
            selectedDocumentId={selectedDocumentId}
            canCreate={canCreate}
            canManage={canManage}
            onCreateDocument={onCreateDocument}
            onRenameFolder={onRenameFolder}
            onDeleteFolder={onDeleteFolder}
            dnd={dnd}
          />
        ))}
      </ul>
      {canManage && dragItem ? (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDropTarget({ type: "root" });
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (dragItem) applyMove(dragItem, { type: "root" });
            finishDrag();
          }}
          className={cn(
            "mt-2 rounded-md border border-dashed px-2 py-2 text-center text-[11px] text-muted-foreground",
            dropTarget?.type === "root" && "border-primary bg-accent/60",
          )}
        >
          {t("knowledge:tree.moveToRoot")}
        </div>
      ) : null}
    </>
  );
}
