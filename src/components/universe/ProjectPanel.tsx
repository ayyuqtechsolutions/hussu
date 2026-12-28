"use client";

import { useEffect, useRef } from "react";
import { UNIVERSE_COPY as COPY } from "@/config/universe";
import { projects } from "@/config/projects";
import { useRetainedValue } from "@/hooks/useRetainedValue";
import { ProjectArt } from "@/components/universe/ProjectArt";
import type { PanelInset } from "@/types/universe";

const DEFAULT_ACCENT = "#ffe2a8";

interface Props {
  projectId: string | null;
  onClose: () => void;
  onInset: (inset: PanelInset | null) => void;
}

const rise = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** "https://www.ayyuq.in/" -> "www.ayyuq.in" (what the visitor reads). */
const displayUrl = (href: string) => href.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * The project's editorial page: oversized title, a few quiet details and the
 * story, laid over the universe on a soft scrim (a column on large screens, a
 * sheet on small ones). Not a card. All content comes from src/config/projects.ts.
 */
export function ProjectPanel({ projectId, onClose, onInset }: Props) {
  const shownId = useRetainedValue(projectId, 900);
  const open = projectId !== null;
  const ref = useRef<HTMLElement>(null);
  const project = projects.find((p) => p.id === shownId) ?? null;

  // Tell the camera how much room the panel takes.
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) {
      onInset(null);
      return;
    }
    const measure = () => {
      const side = window.matchMedia("(min-width: 1024px)").matches;
      onInset(
        side
          ? { edge: "right", size: Math.round(el.offsetWidth * 0.88) }
          : { edge: "bottom", size: Math.round(el.offsetHeight * 0.92) },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [open, shownId, onInset]);

  // Keyboard focus moves into the panel when it opens.
  useEffect(() => {
    if (open) ref.current?.focus({ preventScroll: true });
  }, [open, projectId]);

  if (!project) return null;
  const index = projects.indexOf(project) + 1;
  const tags = project.category.split("/").map((t) => t.trim()).filter(Boolean);
  const words = project.title.split(" ");
  const accent = project.star.color ?? DEFAULT_ACCENT;
  let step = 0;

  return (
    <aside
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="uni-panel-title"
      tabIndex={-1}
      data-state={open ? "open" : "closed"}
      className="uni-panel"
      style={{ "--accent": accent } as React.CSSProperties}
    >
      <div key={project.id} className="uni-panel__inner">
        <div className="uni-panel__top uni-rise" style={rise(step++)}>
          <span className="uni-mono">
            {COPY.projectWord} {String(index).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
          </span>
          {project.status && (
            <span className="uni-status">
              <i aria-hidden className="uni-status__dot" />
              {project.status}
            </span>
          )}
        </div>

        <h2 id="uni-panel-title" className="uni-title">
          {words.map((w, i) => (
            <span key={i} className="uni-title__word uni-rise" style={rise(step++)}>
              {w}
            </span>
          ))}
        </h2>

        {tags.length > 0 && (
          <ul className="uni-tags uni-rise" style={rise(step++)} aria-label="Category">
            {tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}

        {project.shortDescription && (
          <p className="uni-lead uni-rise" style={rise(step++)}>
            {project.shortDescription}
          </p>
        )}

        {/* The website, shown prominently near the top; opens in a new tab. */}
        {project.link && (
          <a
            className="uni-site uni-rise"
            style={rise(step++)}
            href={project.link.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="uni-site__label uni-mono">{project.link.label ?? COPY.siteLabel}</span>
            <span className="uni-site__url">{displayUrl(project.link.href)}</span>
            <svg aria-hidden viewBox="0 0 14 14" className="uni-site__arrow">
              <path d="M3 11 11 3M5 3h6v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}

        {/* A project with its own website and no artwork skips the placeholder art. */}
        {(project.video || project.coverImage || !project.link) && (
        <figure className="uni-media uni-rise" style={rise(step++)}>
          {project.video ? (
            <video
              className="uni-media__el"
              src={project.video.src}
              poster={project.video.poster}
              controls
              playsInline
              preload="none"
            />
          ) : project.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="uni-media__el" src={project.coverImage.src} alt={project.coverImage.alt} />
          ) : (
            <>
              <ProjectArt />
              <figcaption className="uni-mono uni-media__caption">{COPY.placeholderCaption}</figcaption>
            </>
          )}
        </figure>
        )}

        <div className="uni-body uni-rise" style={rise(step++)}>
          {project.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {(project.role || project.status) && (
        <dl className="uni-meta uni-rise" style={rise(step++)}>
          {project.role && (
            <div>
              <dt className="uni-mono">{COPY.roleLabel}</dt>
              <dd>{project.role}</dd>
            </div>
          )}
          {project.status && (
            <div>
              <dt className="uni-mono">{COPY.statusLabel}</dt>
              <dd>{project.status}</dd>
            </div>
          )}
        </dl>
        )}

        <button type="button" onClick={onClose} className="uni-back uni-rise" style={rise(step++)}>
          <svg aria-hidden viewBox="0 0 10 14" className="uni-back__arrow">
            <path d="M8.5 1.5 2 7l6.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{COPY.backToUniverse}</span>
        </button>
      </div>
    </aside>
  );
}
