"use client";

/* eslint-disable @next/next/no-img-element */
import { memo, useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { X, ZoomIn, Play, ExternalLink, ImageOff, RefreshCw } from "lucide-react";

interface MemoizedMarkdownProps {
  content: string;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }
  if (node && typeof node === "object" && "props" in node) {
    return getNodeText((node as { props?: { children?: React.ReactNode } }).props?.children);
  }
  return "";
}

function MarkdownImage({
  src,
  alt,
  onZoom,
}: {
  src: string;
  alt: string;
  onZoom: (data: { src: string; alt: string }) => void;
}) {
  const [hasError, setHasError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  if (hasError) {
    return (
      <span className="block my-4 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/80 p-5 shadow-xs">
        <span className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0">
            <ImageOff className="w-4 h-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-zinc-800 dark:text-zinc-300 truncate">
              {alt || "Training Screenshot"}
            </span>
            <span className="block text-[11px] text-zinc-500 mt-0.5">
              Image could not be loaded directly
            </span>
          </span>
          <button
            type="button"
            onClick={() => {
              setHasError(false);
              setRetryKey((k) => k + 1);
            }}
            className="px-2.5 py-1.5 bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 text-zinc-500 dark:text-zinc-400" />
            <span>Retry</span>
          </button>
        </span>
      </span>
    );
  }

  const effectiveSrc = retryKey > 0 ? `${src}?retry=${retryKey}` : src;

  return (
    <span className="block my-4 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-850 bg-white dark:bg-zinc-950 p-2 shadow-xs group relative">
      <img
        key={effectiveSrc}
        src={effectiveSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="rounded-xl w-full max-h-[450px] object-contain cursor-zoom-in hover:brightness-105 transition"
        onClick={() => onZoom({ src, alt })}
      />
      <span
        onClick={() => onZoom({ src, alt })}
        className="absolute bottom-3 right-3 bg-black/85 hover:bg-black text-white text-[11px] font-semibold px-2.5 py-1 rounded-xl border border-zinc-700 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition cursor-pointer shadow-lg"
      >
        <ZoomIn className="w-3.5 h-3.5" />
        <span>Click to Zoom</span>
      </span>
    </span>
  );
}

export const MemoizedMarkdown = memo(
  function MemoizedMarkdown({ content }: MemoizedMarkdownProps) {
    const [lightboxImage, setLightboxImage] = useState<{ src: string; alt: string } | null>(null);

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && lightboxImage) {
          setLightboxImage(null);
        }
      };
      if (lightboxImage) {
        window.addEventListener("keydown", handleKeyDown);
      }
      return () => window.removeEventListener("keydown", handleKeyDown);
    }, [lightboxImage]);

    return (
      <>
        <div className="prose dark:prose-invert max-w-none text-zinc-800 dark:text-zinc-200 text-sm leading-relaxed prose-headings:font-bold prose-headings:text-zinc-900 dark:prose-headings:text-zinc-100 prose-headings:tracking-tight prose-h1:text-xl prose-h2:text-lg prose-h2:border-b prose-h2:border-zinc-200 dark:prose-h2:border-zinc-800 prose-h2:pb-2 prose-h2:mt-6 prose-h3:text-base prose-h3:text-zinc-800 dark:prose-h3:text-zinc-200 prose-p:text-zinc-700 dark:prose-p:text-zinc-300 prose-p:my-2 prose-a:text-red-600 dark:prose-a:text-red-400 hover:prose-a:text-red-700 dark:hover:prose-a:text-red-300 prose-a:font-semibold prose-strong:text-zinc-900 dark:prose-strong:text-zinc-100 prose-strong:font-bold prose-code:bg-zinc-100 dark:prose-code:bg-zinc-900 prose-code:text-amber-800 dark:prose-code:text-amber-300 prose-code:px-2 prose-code:py-0.5 prose-code:rounded-lg prose-code:border prose-code:border-zinc-250 dark:prose-code:border-zinc-800 prose-code:font-mono prose-code:text-xs prose-pre:bg-zinc-900 dark:prose-pre:bg-zinc-950 prose-pre:border prose-pre:border-zinc-200 dark:prose-pre:border-zinc-850 prose-pre:rounded-2xl prose-ol:space-y-2 prose-ol:my-3 prose-ul:space-y-1.5 prose-li:text-zinc-700 dark:prose-li:text-zinc-300 prose-blockquote:border-l-4 prose-blockquote:border-amber-500 prose-blockquote:bg-amber-50 dark:prose-blockquote:bg-amber-950/20 prose-blockquote:px-4 prose-blockquote:py-2.5 prose-blockquote:rounded-r-2xl prose-blockquote:text-amber-900 dark:prose-blockquote:text-amber-200 prose-blockquote:my-3 prose-blockquote:not-italic prose-table:border prose-table:border-zinc-200 dark:prose-table:border-zinc-800 prose-th:bg-zinc-100 dark:prose-th:bg-zinc-900 prose-th:p-2.5 prose-th:text-xs prose-th:text-zinc-900 dark:prose-th:text-zinc-100 prose-td:p-2.5 prose-td:text-xs prose-td:border-t prose-td:border-zinc-200 dark:prose-td:border-zinc-850">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h1 id={id} className="scroll-mt-24 font-extrabold text-zinc-900 dark:text-zinc-100 text-xl tracking-tight" {...props}>
                    {children}
                  </h1>
                );
              },
              h2: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h2 id={id} className="scroll-mt-24 font-bold text-zinc-900 dark:text-zinc-100 text-lg border-b border-zinc-200 dark:border-zinc-800 pb-2 mt-6 tracking-tight" {...props}>
                    {children}
                  </h2>
                );
              },
              h3: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h3 id={id} className="scroll-mt-24 font-bold text-zinc-800 dark:text-zinc-200 text-base mt-5 tracking-tight" {...props}>
                    {children}
                  </h3>
                );
              },
              h4: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h4 id={id} className="scroll-mt-24 font-bold text-zinc-700 dark:text-zinc-300 text-sm mt-4 tracking-tight" {...props}>
                    {children}
                  </h4>
                );
              },
              h5: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h5 id={id} className="scroll-mt-24 font-semibold text-zinc-700 dark:text-zinc-300 text-xs mt-3 tracking-tight" {...props}>
                    {children}
                  </h5>
                );
              },
              h6: ({ children, ...props }) => {
                const text = getNodeText(children);
                const id = slugify(text);
                return (
                  <h6 id={id} className="scroll-mt-24 font-semibold text-zinc-600 dark:text-zinc-400 text-xs mt-3 tracking-tight" {...props}>
                    {children}
                  </h6>
                );
              },
              img: ({ ...props }: React.ComponentPropsWithoutRef<"img">) => {
                const src = typeof props.src === "string" ? props.src : "";
                const alt = typeof props.alt === "string" ? props.alt : "Redpoint Screenshot";

                return <MarkdownImage src={src} alt={alt} onZoom={setLightboxImage} />;
              },
              a: ({ href, children, ...props }: React.ComponentPropsWithoutRef<"a">) => {
                const url = typeof href === "string" ? href : "";
                const driveMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
                const label = getNodeText(children);
                const isPdf = label.toLowerCase().endsWith(".pdf") || url.toLowerCase().includes(".pdf");
                if (driveMatch && !isPdf) {
                  const fileId = driveMatch[1];
                  const previewUrl = `https://drive.google.com/file/d/${fileId}/preview`;
                  const title = label && !label.startsWith("http") ? label : "Video Walkthrough";

                  return (
                    <span className="block my-6 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-lg">
                      <span className="flex items-center justify-between px-4 py-2.5 bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 text-xs">
                        <span className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100">
                          <span className="w-5 h-5 rounded-md bg-red-100 dark:bg-red-950/70 border border-red-200 dark:border-red-800/60 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                            <Play className="w-2.5 h-2.5 fill-current" />
                          </span>
                          <span className="truncate">{title}</span>
                        </span>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200 flex items-center gap-1.5 transition px-2 py-1 rounded-md hover:bg-zinc-200 dark:hover:bg-zinc-800 no-underline shrink-0"
                        >
                          <span>Open in Drive</span>
                          <ExternalLink className="w-3 h-3 text-zinc-400" />
                        </a>
                      </span>
                      <span className="relative block w-full aspect-video bg-black">
                        <iframe
                          src={previewUrl}
                          className="absolute inset-0 w-full h-full border-0"
                          allow="autoplay; fullscreen"
                          allowFullScreen
                        />
                      </span>
                    </span>
                  );
                }

                return (
                  <a
                    href={href}
                    target={url.startsWith("http") ? "_blank" : undefined}
                    rel={url.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 font-semibold underline underline-offset-2 transition"
                    {...props}
                  >
                    {children}
                  </a>
                );
              },
            }}
          >
            {content}
          </ReactMarkdown>
        </div>

        {/* Image Lightbox Modal */}
        {lightboxImage && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={() => setLightboxImage(null)}
          >
            <div
              className="relative max-w-5xl max-h-[90vh] bg-zinc-950 border border-zinc-800 rounded-3xl p-3 shadow-2xl overflow-hidden flex flex-col items-center animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between pb-2 px-2 border-b border-zinc-850 mb-2">
                <span className="text-xs font-semibold text-zinc-300 truncate">
                  {lightboxImage.alt}
                </span>
                <button
                  onClick={() => setLightboxImage(null)}
                  className="p-1.5 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="overflow-auto flex-1 flex items-center justify-center">
                <img
                  src={lightboxImage.src}
                  alt={lightboxImage.alt}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="max-w-full max-h-[80vh] object-contain rounded-2xl"
                />
              </div>
            </div>
          </div>
        )}
      </>
    );
  },
  (prevProps, nextProps) => prevProps.content === nextProps.content
);
