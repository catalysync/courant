"use client";

import { Button } from "@/components/ui/button";
import { UploadIcon, CheckCircle2Icon, AlertCircleIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Upload } from "tus-js-client";

interface StudioUploaderProps {
  endpoint?: string | null;
  onSuccess: () => void;
  onRetry?: () => void;
}

type UploadState = "idle" | "uploading" | "done" | "error";

const STREAM_NOT_READY = /not configured|Stream API|CF_API_TOKEN|CF_ACCOUNT_ID|Authentication error/i;

/**
 * Turns a raw upload or API error into a message the creator can act on.
 * Stream not being activated or configured is the most common cause, so it gets its own message.
 */
export const describeUploadError = (message: string, prefix = "Upload failed") => {
  if (STREAM_NOT_READY.test(message)) {
    return "Video uploads are not available yet. Cloudflare Stream is not set up for this site.";
  }
  const detail = message.trim().slice(0, 200);
  return detail ? `${prefix}: ${detail}` : prefix;
};

/**
 * Uploads a file to a Cloudflare Stream direct-upload URL (TUS protocol) using tus-js-client.
 * Replaces the Mux uploader.
 */
export const StudioUploader = ({ endpoint, onSuccess, onRetry }: StudioUploaderProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<Upload | null>(null);
  const finishedRef = useRef(false);
  const [state, setState] = useState<UploadState>("idle");
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Closing the modal unmounts the uploader; stop any upload still running so it cannot continue unseen.
  useEffect(() => {
    return () => {
      if (!finishedRef.current) void uploadRef.current?.abort();
    };
  }, []);

  const startUpload = useCallback(
    async (file: File) => {
      if (!endpoint) {
        setError("Upload session expired. Try again.");
        setState("error");
        return;
      }
      if (file.type && !file.type.startsWith("video/")) {
        setError("That file is not a video. Choose a video file to upload.");
        return;
      }

      setError(null);
      setState("uploading");
      setProgress(0);
      finishedRef.current = false;

      // tus-js-client is only needed for the upload flow; dynamic import keeps
      // it out of the initial bundle and code-splits onto the studio page.
      try {
        const tus = await import("tus-js-client");
        const upload = new tus.Upload(file, {
          endpoint,
          retryDelays: [0, 1000, 3000, 5000],
          chunkSize: 5 * 1024 * 1024,
          metadata: { filename: file.name, filetype: file.type },
          onProgress: (bytesUploaded, bytesTotal) => {
            const pct = bytesTotal ? Math.floor((bytesUploaded / bytesTotal) * 100) : 0;
            setProgress(pct);
          },
          onSuccess: () => {
            finishedRef.current = true;
            uploadRef.current = null;
            setState("done");
            onSuccess();
          },
          onError: (err) => {
            uploadRef.current = null;
            setError(describeUploadError(err.message));
            setState("error");
          },
        });
        uploadRef.current = upload;
        upload.start();
      } catch (err) {
        setError(
          describeUploadError(err instanceof Error ? err.message : "", "Could not start the upload"),
        );
        setState("error");
      }
    },
    [endpoint, onSuccess],
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (state === "uploading") return;
    const file = e.dataTransfer.files?.[0];
    if (file) void startUpload(file);
  };

  const onSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the input so picking the same file again after a failure still fires onChange.
    e.target.value = "";
    if (file && state !== "uploading") void startUpload(file);
  };

  if (state === "done") {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-10">
        <CheckCircle2Icon className="size-12 text-green-500" />
        <p className="text-sm text-muted-foreground">Upload complete — processing video…</p>
      </div>
    );
  }

  const canRetry = state === "error" && !!onRetry;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className="flex flex-col items-center gap-6 py-4"
    >
      <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={onSelect} />
      <div
        className={`flex flex-col items-center justify-center gap-2 rounded-full bg-muted h-32 w-32 transition-colors ${
          dragging ? "bg-accent" : ""
        }`}
      >
        <UploadIcon className="size-10 text-muted-foreground" />
      </div>
      <div className="flex flex-col gap-2 text-center">
        <p className="text-sm">Drag and drop a video file to upload</p>
        <p className="text-xs text-muted-foreground">
          Your videos will be private until you publish them
        </p>
      </div>

      {state === "uploading" && (
        <div className="w-full flex flex-col items-center gap-2">
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">{progress}%</p>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-start gap-2 text-destructive text-sm text-left">
          <AlertCircleIcon className="size-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {state !== "uploading" && (
        <Button
          type="button"
          className="rounded-full"
          onClick={canRetry ? onRetry : () => inputRef.current?.click()}
        >
          <UploadIcon className="size-4 mr-2" />
          {canRetry ? "Try again" : "Select file"}
        </Button>
      )}
    </div>
  );
};
