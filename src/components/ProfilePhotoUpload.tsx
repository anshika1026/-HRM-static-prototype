'use client';

import { useEffect, useState } from 'react';
import { apiFetch, resolveAvatarUrl } from '@/lib/http';
import { PrivateImage } from '@/components/PrivateImage';

type Props = { userId?: string; value: string | null; uploadPath: string; removePath: string; previewPath?: string; resourceLabel?: string; onChange: (value: string | null) => void; disabled?: boolean };

export function ProfilePhotoUpload({ userId, value, resourceLabel = 'Profile photo', onChange, disabled = false }: Props) {
  const [file, setFile] = useState<File | null>(null); const [preview, setPreview] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [maxBytes, setMaxBytes] = useState(5 * 1024 * 1024);
  useEffect(() => { let active = true; void apiFetch('/settings/upload-limits').then((response) => response.ok ? response.json() : null).then((limits: { imageMaxBytes?: number; profilePhotoMaxBytes?: number } | null) => { const limit = resourceLabel === 'Profile photo' ? limits?.profilePhotoMaxBytes ?? limits?.imageMaxBytes : limits?.imageMaxBytes; if (active && Number.isSafeInteger(limit) && limit! > 0) setMaxBytes(limit!); }).catch(() => {}); return () => { active = false; }; }, [resourceLabel]);
  useEffect(() => { if (!file) { setPreview(''); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const select = (selected?: File) => {
    setError(''); setNotice('');
    if (!selected) { setFile(null); return; }
    const extension = selected.name.split('.').at(-1)?.toLowerCase();
    const mimeOk = selected.type === 'image/png' || selected.type === 'image/jpeg';
    const extensionOk = selected.type === 'image/png' ? extension === 'png' : selected.type === 'image/jpeg' && ['jpg', 'jpeg'].includes(extension ?? '');
    if (!mimeOk || !extensionOk) { setFile(null); setError('Choose a PNG or JPG/JPEG image file.'); return; }
    if (selected.size > maxBytes) { setFile(null); setError(`Images must be ${Math.max(1, Math.floor(maxBytes / 1024 / 1024))} MB or smaller.`); return; }
    setFile(selected);
  };
  const upload = async () => {
    if (!file) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read this image.')); reader.onerror = () => reject(new Error('Could not read this image.')); reader.readAsDataURL(file); });
      const isCompanyLogo = resourceLabel === 'Company logo';
      const next = isCompanyLogo ? `company-logo:${dataUrl}` : dataUrl;
      if (isCompanyLogo) localStorage.setItem('hrm-prototype-company-logo', dataUrl);
      else {
        localStorage.setItem(`hrm-prototype-profile-photo:${userId ?? 'current'}`, dataUrl);
        try { const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null'); if (session && (!userId || session.id === userId)) { session.avatarUrl = dataUrl; localStorage.setItem('hrm-prototype-user', JSON.stringify(session)); } } catch { /* A missing session does not block the local preview. */ }
      }
      onChange(next); window.dispatchEvent(new CustomEvent(isCompanyLogo ? 'company-logo-updated' : 'profile-photo-updated', { detail: isCompanyLogo ? dataUrl : next })); setFile(null); setNotice(`${resourceLabel} saved on this device.`);
    } catch (cause) { setError(cause instanceof TypeError ? 'Could not reach the HR service. Check your connection and try again.' : cause instanceof Error ? cause.message : `${resourceLabel} upload failed. Try again.`); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (!window.confirm(`Remove this ${resourceLabel.toLowerCase()}?`)) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const isCompanyLogo = resourceLabel === 'Company logo';
      if (isCompanyLogo) localStorage.removeItem('hrm-prototype-company-logo');
      else {
        localStorage.removeItem(`hrm-prototype-profile-photo:${userId ?? 'current'}`);
        try { const session = JSON.parse(localStorage.getItem('hrm-prototype-user') ?? 'null'); if (session && (!userId || session.id === userId)) { session.avatarUrl = null; localStorage.setItem('hrm-prototype-user', JSON.stringify(session)); } } catch { /* Ignore invalid local demo session data. */ }
      }
      onChange(null); window.dispatchEvent(new CustomEvent(isCompanyLogo ? 'company-logo-updated' : 'profile-photo-updated', { detail: null })); setFile(null); setNotice(`${resourceLabel} removed.`);
    } catch (cause) { setError(cause instanceof TypeError ? 'Could not reach the HR service. Check your connection and try again.' : cause instanceof Error ? cause.message : `${resourceLabel} could not be removed.`); }
    finally { setBusy(false); }
  };
  const storedImage = value?.startsWith('company-logo:') ? value.slice('company-logo:'.length) : resolveAvatarUrl(value, userId);
  const image = preview || storedImage;
  return <div className="flex flex-wrap items-center gap-3" aria-label="Profile photo controls">
    {image && <PrivateImage src={image} alt={`${resourceLabel} preview`} className={`h-16 w-16 border border-border ${resourceLabel === 'Company logo' ? 'rounded-lg object-contain p-1' : 'rounded-full object-cover'}`} />}
    <div className="flex flex-wrap items-center gap-2"><label className="cursor-pointer rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted">{value ? `Replace ${resourceLabel.toLowerCase()}` : `Choose ${resourceLabel.toLowerCase()}`}<input disabled={disabled || busy} type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" className="sr-only" onChange={(event) => select(event.currentTarget.files?.[0])} /></label>{file && <><button type="button" disabled={busy} onClick={() => void upload()} className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Uploading…' : `Upload ${resourceLabel.toLowerCase()}`}</button><button type="button" disabled={busy} onClick={() => setFile(null)} className="rounded-lg border border-border px-3 py-2 text-sm">Cancel</button></>}{value && !file && <button type="button" disabled={disabled || busy} onClick={() => void remove()} className="rounded-lg border border-border px-3 py-2 text-sm text-red-700">Remove</button>}</div>
    <span className="w-full text-xs text-muted-foreground">PNG or JPG/JPEG, up to {Math.max(1, Math.floor(maxBytes / 1024 / 1024))} MB. Your selection is previewed before upload.</span>
    {error && <p role="alert" className="w-full text-xs text-red-700">{error}</p>}{notice && <p role="status" className="w-full text-xs text-emerald-700">{notice}</p>}
  </div>;
}
