import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageContext";

interface ImageLightboxProps {
  src: string;
  alt: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  src,
  alt,
  onClose,
}) => {
  const { t } = useLanguage();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const modal = (
    <div
      className="animate-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-[#1F1E1C]/65 p-6"
      role="dialog"
      aria-modal="true"
      aria-label={alt || t.lightbox.defaultAlt}
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative max-h-[90vh] max-w-5xl overflow-auto rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.lightbox.close}
          className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-md border border-[#E5E3DC] bg-[#FFFFFF] text-[#1F1E1C] hover:bg-[#F4F3EF]"
        >
          <X className="size-4" strokeWidth={1.5} />
        </button>
        <img
          src={src}
          alt={alt}
          className="mx-auto h-auto max-w-full rounded-lg object-contain"
        />
        {alt && (
          <p className="mt-3 text-center text-xs text-[#6B6860]">{alt}</p>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return modal;
  return createPortal(modal, document.body);
};
