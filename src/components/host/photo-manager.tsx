'use client';

import type { ChangeEvent, DragEvent } from 'react';
import { useId, useRef, useState } from 'react';
import { Badge } from '@/components/card';
import { Alert, InputError } from '@/components/form';
import { useActionFeedback } from '@/components/use-action-feedback';
import {
    confirmPropertyPhotoAction,
    deletePropertyPhotoAction,
    reorderPropertyPhotosAction,
} from '@/lib/actions/host';
import { plural } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { HostProperty } from '@/types';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

type SignedUploadResponse = {
    upload_url: string;
    params: {
        api_key: string;
        folder: string;
        timestamp: number;
        signature: string;
    };
};

type CloudinaryUploadedPhoto = {
    public_id: string;
    version: number;
    signature: string;
};

function uploadFileToCloudinary(
    uploadUrl: string,
    params: SignedUploadResponse['params'],
    file: File,
): Promise<CloudinaryUploadedPhoto> {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('api_key', params.api_key);
        formData.append('folder', params.folder);
        formData.append('timestamp', String(params.timestamp));
        formData.append('signature', params.signature);
        formData.append('file', file);

        const xhr = new XMLHttpRequest();
        xhr.open('POST', uploadUrl);
        xhr.responseType = 'json';

        xhr.onload = () => {
            const payload = xhr.response as
                | (CloudinaryUploadedPhoto & { error?: { message?: string } })
                | null;
            if (
                xhr.status >= 200 &&
                xhr.status < 300 &&
                payload?.public_id &&
                payload.version &&
                payload.signature
            ) {
                resolve({
                    public_id: payload.public_id,
                    version: payload.version,
                    signature: payload.signature,
                });
                return;
            }
            reject(
                new Error(
                    payload?.error?.message ??
                        `Échec de l’envoi de « ${file.name} ».`,
                ),
            );
        };

        xhr.onerror = () =>
            reject(new Error(`Erreur réseau lors de l’envoi de « ${file.name} ».`));

        xhr.send(formData);
    });
}

export function PhotoManager({
    property,
    minPhotos,
    maxPhotos,
    onImagesChange,
}: {
    property: HostProperty;
    minPhotos: number;
    maxPhotos: number;
    cloudinaryDirectUpload?: boolean;
    onImagesChange?: (images: HostProperty['images']) => void;
}) {
    const slug = property.slug;
    const inputId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const { pushToast } = useActionFeedback();

    const [items, setItems] = useState<HostProperty['images']>(property.images);
    const [uploadingCount, setUploadingCount] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [draggedId, setDraggedId] = useState<number | null>(null);
    const [dragOverId, setDragOverId] = useState<number | null>(null);
    const [isFileDragOver, setIsFileDragOver] = useState(false);

    const remainingSlots = Math.max(0, maxPhotos - items.length);

    function syncItems(next: HostProperty['images']) {
        setItems(next);
        onImagesChange?.(next);
    }

    async function handleFiles(fileList: FileList | File[]) {
        const files = Array.from(fileList);
        if (files.length === 0) return;

        setError(null);

        const validFiles: File[] = [];
        for (const file of files) {
            if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
                setError(
                    `Format non supporté pour « ${file.name} » (JPEG, PNG ou WebP uniquement).`,
                );
                continue;
            }
            if (file.size > MAX_IMAGE_BYTES) {
                setError(`« ${file.name} » dépasse 10 Mo.`);
                continue;
            }
            validFiles.push(file);
        }

        const toUpload = validFiles.slice(0, remainingSlots);
        if (toUpload.length === 0) {
            if (remainingSlots === 0) {
                setError(`Limite maximale de ${maxPhotos} photos atteinte.`);
            }
            return;
        }

        setUploadingCount(toUpload.length);
        let latestImages = items;

        try {
            for (const file of toUpload) {
                const sigRes = await fetch(
                    `/api/host/properties/${encodeURIComponent(slug)}/photos/signature`,
                    { method: 'POST' },
                );
                if (!sigRes.ok) {
                    const body = (await sigRes.json().catch(() => null)) as {
                        error?: string;
                    } | null;
                    throw new Error(
                        body?.error ?? 'Impossible de préparer l’envoi des photos.',
                    );
                }

                const signed = (await sigRes.json()) as SignedUploadResponse;
                const uploaded = await uploadFileToCloudinary(
                    signed.upload_url,
                    signed.params,
                    file,
                );

                const confirmed = await confirmPropertyPhotoAction({
                    slug,
                    cloudinary_public_id: uploaded.public_id,
                    version: uploaded.version,
                    signature: uploaded.signature,
                });

                if (!confirmed.ok) {
                    throw new Error(confirmed.error ?? 'Échec de la confirmation de la photo.');
                }

                if (confirmed.data?.images) {
                    latestImages = confirmed.data.images;
                    syncItems(latestImages);
                }
                setUploadingCount((c) => Math.max(0, c - 1));
            }

            pushToast({
                type: 'success',
                message: `${plural(toUpload.length, 'photo ajoutée')}.`,
            });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Une erreur est survenue lors de l’envoi.',
            );
        } finally {
            setUploadingCount(0);
            if (inputRef.current) {
                inputRef.current.value = '';
            }
        }
    }

    function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
        if (event.target.files) {
            void handleFiles(event.target.files);
        }
    }

    function handleDropZoneDrop(event: DragEvent<HTMLDivElement>) {
        event.preventDefault();
        setIsFileDragOver(false);
        if (event.dataTransfer.files?.length) {
            void handleFiles(event.dataTransfer.files);
        }
    }

    async function handleDelete(photoId: number) {
        setError(null);
        const res = await deletePropertyPhotoAction({ slug, imageId: photoId });
        if (!res.ok) {
            setError(res.error ?? 'Impossible de supprimer la photo.');
            return;
        }
        if (res.data?.images) {
            syncItems(res.data.images);
        } else {
            syncItems(items.filter((i) => i.id !== photoId));
        }
        if (res.toast) {
            pushToast(res.toast);
        }
    }

    async function handleReorderDrop(targetId: number) {
        if (draggedId === null || draggedId === targetId) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const fromIndex = items.findIndex((i) => i.id === draggedId);
        const toIndex = items.findIndex((i) => i.id === targetId);
        if (fromIndex === -1 || toIndex === -1) {
            setDraggedId(null);
            setDragOverId(null);
            return;
        }

        const reordered = [...items];
        const [moved] = reordered.splice(fromIndex, 1);
        reordered.splice(toIndex, 0, moved);

        syncItems(reordered);
        setDraggedId(null);
        setDragOverId(null);

        const res = await reorderPropertyPhotosAction({
            slug,
            order: reordered.map((i) => i.id),
        });
        if (!res.ok) {
            setError(res.error ?? 'Impossible de réorganiser les photos.');
            syncItems(items);
            return;
        }
        if (res.data?.images) {
            syncItems(res.data.images);
        }
    }

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        Photos du bien ({items.length}/{maxPhotos})
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Ajoutez plusieurs photos d’un coup (envoi automatique). Glissez-déposez les photos pour les réorganiser — la première photo est la couverture.
                    </p>
                </div>
                {items.length < minPhotos && (
                    <Badge tone="warning">
                        Minimum {minPhotos} photos requises
                    </Badge>
                )}
            </div>

            {error && <Alert tone="warning">{error}</Alert>}

            {/* Zone unique d'ajout multiple avec glisser-déposer */}
            <div
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsFileDragOver(true);
                }}
                onDragLeave={() => setIsFileDragOver(false)}
                onDrop={handleDropZoneDrop}
                className={cn(
                    'flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition',
                    isFileDragOver
                        ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/30'
                        : 'border-zinc-300 bg-zinc-50/70 hover:border-primary-400 dark:border-zinc-700 dark:bg-zinc-900/50',
                )}
            >
                <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadingCount > 0 || remainingSlots === 0}
                    onChange={handleInputChange}
                    className="sr-only"
                />
                <label
                    htmlFor={inputId}
                    className={cn(
                        'inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-primary-700',
                        (uploadingCount > 0 || remainingSlots === 0) &&
                            'pointer-events-none opacity-60',
                    )}
                >
                    {uploadingCount > 0
                        ? `Téléversement en cours (${uploadingCount} restante${uploadingCount > 1 ? 's' : ''})…`
                        : '+ Ajouter des photos'}
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Glissez-déposez vos images ici ou cliquez pour en sélectionner plusieurs (JPEG, PNG, WebP · max 10 Mo).
                </p>
                <InputError message={undefined} />
            </div>

            {/* Grille réorganisable par Drag & Drop */}
            {items.length > 0 && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {items.map((img, index) => {
                        const isCover = index === 0;
                        const isDragging = draggedId === img.id;
                        const isDragOver =
                            dragOverId === img.id && draggedId !== img.id;

                        return (
                            <div
                                key={img.id}
                                draggable
                                onDragStart={() => setDraggedId(img.id)}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setDragOverId(img.id);
                                }}
                                onDragLeave={() => setDragOverId(null)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    void handleReorderDrop(img.id);
                                }}
                                onDragEnd={() => {
                                    setDraggedId(null);
                                    setDragOverId(null);
                                }}
                                className={cn(
                                    'group relative aspect-4/3 cursor-grab overflow-hidden rounded-2xl border bg-zinc-100 transition active:cursor-grabbing dark:bg-zinc-800',
                                    isCover
                                        ? 'border-primary-500 ring-2 ring-primary-500/30'
                                        : 'border-zinc-200 dark:border-zinc-700',
                                    isDragging && 'opacity-40',
                                    isDragOver && 'scale-[1.02] border-primary-500 ring-2 ring-primary-500',
                                )}
                            >
                                {img.url ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={img.url}
                                        alt=""
                                        className="size-full object-cover"
                                    />
                                ) : (
                                    <div className="flex size-full items-center justify-center text-xs text-zinc-400">
                                        Traitement…
                                    </div>
                                )}

                                {isCover && (
                                    <span className="absolute top-2 left-2 rounded-full bg-primary-600 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
                                        Couverture
                                    </span>
                                )}

                                <button
                                    type="button"
                                    onClick={() => void handleDelete(img.id)}
                                    aria-label="Supprimer cette photo"
                                    className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/65 text-xs font-bold text-white opacity-90 transition hover:bg-red-600"
                                >
                                    ×
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
