import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { resolvePhotoUrl, getPhotoFromLocalDb } from '../utils/studentPhotoHelper';

interface StudentPhotoImgProps {
  student?: {
    id?: string;
    diseCode?: string;
    photoUrl?: string;
    photoPath?: string;
    studentName?: string;
  } | null;
  className?: string;
  alt?: string;
  fallback?: React.ReactNode;
}

export const StudentPhotoImg: React.FC<StudentPhotoImgProps> = ({
  student,
  className = 'w-9 h-11 rounded-md object-cover border border-slate-300 shadow-2xs shrink-0 bg-white',
  alt = '',
  fallback,
}) => {
  const effectivePhotoPath =
    student?.photoPath ||
    (student?.diseCode && student?.id
      ? `schools/${student.diseCode.replace(/[^a-zA-Z0-9_-]/g, '_')}/students/${student.id.replace(/[^a-zA-Z0-9_-]/g, '_')}/photo.jpg`
      : undefined);

  const [src, setSrc] = useState<string | null>(
    student?.photoUrl && (student.photoUrl.startsWith('data:') || student.photoUrl.startsWith('https://'))
      ? student.photoUrl
      : null
  );
  const [hasError, setHasError] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setHasError(false);

    const loadPhoto = async () => {
      // 1. Direct persistent data URL (synced from Firestore)
      if (student?.photoUrl && student.photoUrl.startsWith('data:')) {
        if (isMounted) setSrc(student.photoUrl);
        return;
      }

      // 2. Check persistent IndexedDB via effectivePhotoPath first (works offline, avoids expired blob: URLs & Storage CORS issues during PDF/Print)
      if (effectivePhotoPath) {
        const blob = await getPhotoFromLocalDb(effectivePhotoPath);
        if (blob && isMounted) {
          const dataUrl = await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          });
          if (isMounted && dataUrl) {
            setSrc(dataUrl);
            return;
          }
        }
      }

      // 3. Use Firebase Storage / HTTPS URL if available
      if (student?.photoUrl && student.photoUrl.startsWith('https://')) {
        if (isMounted) setSrc(student.photoUrl);
        return;
      }

      // 4. Fallback resolver (skip expired blob: URLs if nothing in IndexedDB)
      if (effectivePhotoPath) {
        const resolved = await resolvePhotoUrl(effectivePhotoPath, student?.photoUrl);
        if (isMounted) setSrc(resolved || null);
      } else if (student?.photoUrl && !student.photoUrl.startsWith('blob:')) {
        if (isMounted) setSrc(student.photoUrl);
      } else {
        if (isMounted) setSrc(null);
      }
    };

    loadPhoto();

    return () => {
      isMounted = false;
    };
  }, [student?.photoUrl, effectivePhotoPath]);

  if (!src || hasError) {
    return (
      <>
        {fallback || (
          <div className="w-9 h-11 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
            <User className="w-5 h-5 text-slate-300" />
          </div>
        )}
      </>
    );
  }

  return (
    <img
      src={src}
      alt={alt || student?.studentName || 'Student Photo'}
      className={className}
      onError={async () => {
        if (effectivePhotoPath && !src.startsWith('data:')) {
          const blob = await getPhotoFromLocalDb(effectivePhotoPath);
          if (blob) {
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === 'string') {
                setSrc(reader.result);
              } else {
                setHasError(true);
              }
            };
            reader.readAsDataURL(blob);
            return;
          }
        }
        setHasError(true);
      }}
    />
  );
};
