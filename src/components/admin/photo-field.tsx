"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AdminForm, type AdminAction } from "./admin-form";

/**
 * Upload or remove one photo. Shows the chosen file before it's saved; `fallback` is what
 * visitors see when there's no photo, so the owner knows the result either way.
 */
export function PhotoField({
  id,
  photoUrl,
  accept,
  maxMb,
  fallback,
  upload,
  remove,
}: {
  id: string;
  photoUrl: string | null;
  accept: string;
  maxMb: number;
  fallback: ReactNode;
  upload: AdminAction;
  remove: AdminAction;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState(photoUrl);
  // Once the saved photo changes (uploaded or removed), drop the local preview but keep the form's message.
  if (savedUrl !== photoUrl) {
    setSavedUrl(photoUrl);
    setPreview(null);
    setFileName(null);
  }
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const shown = preview ?? photoUrl;

  return (
    // Side by side only when the panel is wide enough; stacked in a sidebar panel or on phones.
    <div className="@container">
      <div className="grid gap-5 @lg:grid-cols-[220px_1fr] @lg:items-start">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-72 overflow-hidden rounded-xl bg-shell ring-1 ring-line">
          {shown ? (
            // A plain <img>: it previews a local blob URL before upload, which next/image can't load.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            fallback
          )}
          {preview && <span className="absolute top-2 left-2 rounded-full bg-ink/75 px-2.5 py-1 text-xs font-medium text-white">Preview, not saved yet</span>}
        </div>

        <div className="space-y-4">
          <AdminForm action={upload} submitLabel={photoUrl ? "Save new photo" : "Save photo"} trackChanges>
            <input type="hidden" name="id" value={id} />
            <label className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-control border border-ink/25 px-4 text-sm font-semibold transition hover:border-ink hover:bg-white has-focus-visible:ring-2 has-focus-visible:ring-ink">
              {photoUrl || preview ? "Choose a different photo" : "Choose a photo"}
              <input
                type="file"
                name="photo"
                accept={accept}
                required
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  setPreview(file ? URL.createObjectURL(file) : null);
                  setFileName(file?.name ?? null);
                }}
              />
            </label>
            {fileName && <p className="truncate text-sm font-medium">{fileName}</p>}
            <p className="text-xs text-muted">
              JPEG, PNG or WebP up to {maxMb} MB. A portrait photo of the finished style works best; it&apos;s cropped to fit each card.
              {!photoUrl && " Without a photo, visitors see the design shown here."}
            </p>
          </AdminForm>
          {photoUrl && !preview && (
            <AdminForm action={remove} submitLabel="Remove photo" variant="danger" confirm="Remove this photo? Visitors will see the placeholder design instead.">
              <input type="hidden" name="id" value={id} />
            </AdminForm>
          )}
        </div>
      </div>
    </div>
  );
}
