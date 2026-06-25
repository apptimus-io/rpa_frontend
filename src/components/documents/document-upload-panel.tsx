"use client";

import { AlertCircle, FileText, RefreshCw, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DocumentDeleteButton } from "@/components/documents/document-delete-button";
import type { DocumentUploadSignature, SubmissionDocument } from "@/types/domain";

const typeLabels: Record<SubmissionDocument["documentType"], string> = {
  pdf: "PDF",
  docx: "DOCX",
  spreadsheet: "Spreadsheet",
  csv: "CSV",
  image: "Image",
  other: "Other"
};

type StagedDocument = {
  id: string;
  filename: string;
  size: number;
  type: SubmissionDocument["documentType"];
  progress: number;
  status: "staged" | "uploading" | "ready" | "failed";
  error?: string;
};

const acceptedTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "image/png",
  "image/jpeg"
]);

function documentType(file: File): SubmissionDocument["documentType"] {
  const filename = file.name.toLowerCase();
  if (file.type === "application/pdf" || filename.endsWith(".pdf")) return "pdf";
  if (filename.endsWith(".docx")) return "docx";
  if (filename.endsWith(".csv") || file.type === "text/csv") return "csv";
  if (filename.endsWith(".xls") || filename.endsWith(".xlsx") || file.type.includes("spreadsheet") || file.type === "application/vnd.ms-excel") return "spreadsheet";
  if (file.type.startsWith("image/")) return "image";
  return "other";
}

function fileSizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function canAcceptFile(file: File, signature?: DocumentUploadSignature) {
  const maxBytes = signature?.maxUploadBytes ?? 25 * 1024 * 1024;
  if (!acceptedTypes.has(file.type) && !/\.(pdf|docx|xlsx?|csv|png|jpe?g)$/i.test(file.name)) {
    return "Only PDF, DOCX, XLS, XLSX, CSV, PNG, and JPG files are supported.";
  }
  if (file.size > maxBytes) {
    return `File exceeds the ${fileSizeLabel(maxBytes)} limit.`;
  }
  return null;
}

export function DocumentUploadPanel({
  documents,
  signature,
  mode = "detail",
  canDelete = false,
  onDocumentCountChange
}: {
  documents: SubmissionDocument[];
  signature?: DocumentUploadSignature;
  mode?: "new" | "detail";
  canDelete?: boolean;
  onDocumentCountChange?: (count: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [stagedDocuments, setStagedDocuments] = useState<StagedDocument[]>([]);
  const readyCount = useMemo(() => stagedDocuments.filter((document) => document.status === "ready").length, [stagedDocuments]);

  useEffect(() => {
    onDocumentCountChange?.(readyCount);
  }, [onDocumentCountChange, readyCount]);

  function runUploadSimulation(id: string) {
    setStagedDocuments((current) => current.map((document) => (
      document.id === id ? { ...document, status: "uploading", progress: Math.max(document.progress, 12), error: undefined } : document
    )));

    const interval = window.setInterval(() => {
      setStagedDocuments((current) => current.map((document) => {
        if (document.id !== id || document.status !== "uploading") {
          return document;
        }
        const nextProgress = Math.min(100, document.progress + 22);
        if (nextProgress >= 100) {
          window.clearInterval(interval);
          return { ...document, progress: 100, status: "ready" };
        }
        return { ...document, progress: nextProgress };
      }));
    }, 180);
  }

  function addFiles(files: FileList | File[]) {
    const incoming = Array.from(files);
    if (!incoming.length) {
      return;
    }

    const created: StagedDocument[] = incoming.map((file) => {
      const error = canAcceptFile(file, signature);
      return {
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        filename: file.name,
        size: file.size,
        type: documentType(file),
        progress: error ? 0 : 4,
        status: error ? "failed" as const : "staged" as const,
        error: error ?? undefined
      };
    });

    setStagedDocuments((current) => [...current, ...created]);
    for (const document of created.filter((item) => item.status === "staged")) {
      runUploadSimulation(document.id);
    }
  }

  function removeStagedDocument(id: string) {
    setStagedDocuments((current) => current.filter((document) => document.id !== id));
  }

  return (
    <div className="grid">
      <div
        className={`upload-zone${isDragging ? " dragging" : ""}`}
        onDragEnter={(event) => {
          if (mode !== "new") return;
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => {
          if (mode !== "new") return;
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          if (mode !== "new") return;
          event.preventDefault();
          setIsDragging(false);
          addFiles(event.dataTransfer.files);
        }}
      >
        <div>
          <UploadCloud size={24} />
          <strong style={{ display: "block", marginTop: 8 }}>
            {mode === "new" ? "Stage customer documents" : "Upload signed document"}
          </strong>
          <span className="muted">
            PDF, DOCX, XLS, XLSX, CSV, PNG, and JPG files use the backend Cloudinary signature route before metadata is saved.
          </span>
          {mode === "new" ? (
            <div style={{ marginTop: 12 }}>
              <button className="button" type="button" onClick={() => inputRef.current?.click()}>
                <UploadCloud size={16} />
                Choose files
              </button>
              <input
                ref={inputRef}
                aria-label="Upload submission documents"
                type="file"
                multiple
                accept=".pdf,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,image/png,image/jpeg"
                hidden
                onChange={(event) => {
                  if (event.target.files) {
                    addFiles(event.target.files);
                    event.target.value = "";
                  }
                }}
              />
            </div>
          ) : null}
        </div>
      </div>

      {signature ? (
        <div className="alert alert-info">
          <strong>Upload contract ready</strong>
          <span>
            Folder `{signature.folder}` uses `{signature.resourceType}` resources. Secrets stay server-side; the UI only receives upload parameters.
          </span>
        </div>
      ) : null}

      {mode === "new" && stagedDocuments.length ? (
        <div className="grid" aria-label="Staged upload queue">
          {stagedDocuments.map((document) => (
            <div className="document-row document-row-progress" key={document.id}>
              {document.status === "failed" ? <AlertCircle size={18} /> : <FileText size={18} />}
              <div>
                <strong>{document.filename}</strong>
                <span className="muted" style={{ display: "block" }}>
                  {typeLabels[document.type]} - {fileSizeLabel(document.size)} - {document.status}
                </span>
                <div className="progress-track" aria-label={`${document.filename} upload progress`}>
                  <span className={`progress-bar ${document.status}`} style={{ width: `${document.progress}%` }} />
                </div>
                {document.error ? <span className="muted" style={{ display: "block" }}>{document.error}</span> : null}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {document.status === "failed" ? (
                  <button className="icon-button" type="button" title="Retry upload" aria-label={`Retry ${document.filename}`} onClick={() => runUploadSimulation(document.id)}>
                    <RefreshCw size={15} />
                  </button>
                ) : null}
                <button className="icon-button" type="button" title="Remove document" aria-label={`Remove ${document.filename}`} onClick={() => removeStagedDocument(document.id)}>
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid">
        {documents.length ? (
          documents.map((document) => (
            <div className="document-row" key={document.id}>
              <FileText size={18} />
              <div>
                <strong>{document.filename}</strong>
                <span className="muted" style={{ display: "block" }}>
                  {typeLabels[document.documentType]} - uploaded {new Date(document.createdAt).toLocaleString()}
                </span>
              </div>
              {canDelete ? (
                <DocumentDeleteButton submissionId={document.submissionId} documentId={document.id} />
              ) : (
                <ShieldCheck size={18} aria-label="Stored for portal upload" />
              )}
            </div>
          ))
        ) : mode === "new" && stagedDocuments.length ? (
          <div className="alert alert-info">
            <strong>{readyCount} customer document{readyCount === 1 ? "" : "s"} staged</strong>
            <span>These files will be counted for the queued submission. Upload metadata stays prepared through the backend contract.</span>
          </div>
        ) : (
          <div className="empty-state" style={{ minHeight: 140 }}>
            <FileText size={24} />
            <strong>No documents attached</strong>
            <span className="muted">Attach customer documents before queueing portal jobs.</span>
          </div>
        )}
      </div>
    </div>
  );
}
