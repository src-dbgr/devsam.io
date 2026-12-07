import React, { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";

// Text of a markdown heading as React renders it (strings, code, emphasis).
export const textOf = (children) =>
  React.Children.toArray(children)
    .map((child) =>
      typeof child === "string" || typeof child === "number"
        ? String(child)
        : textOf(child?.props?.children),
    )
    .join("");

export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");

// The level-2 headings of a markdown text, outside code fences.
export const chaptersOf = (markdown) => {
  const chapters = [];
  let inFence = false;
  for (const line of (markdown || "").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    const match = !inFence && /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) {
      const text = match[1].replace(/[`*_]/g, "");
      chapters.push({ id: slugify(text), text });
    }
  }
  return chapters;
};

// Air between the top of the reading area and the line a heading has to
// pass to become the current chapter (px). Chapter links land a little
// above it (scroll-margin-top in globals.css).
const READING_OFFSET = 28;

const chapterNumber = (index) => String(index + 1).padStart(2, "0");

// The chapter the reader is in: the last heading that has reached the top
// of the reading area (just below the navigation and the chapter bar), or
// null above the first chapter and below the end of the article (the
// element `endRef` points to).
const useActiveChapter = (chapters, endRef) => {
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    const headings = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter(Boolean);
    if (!headings.length) {
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      // The reading area starts below the navigation and, where it is
      // shown, the chapter bar (also while it is still hidden).
      const nav = document.querySelector(".navbar");
      const bar = document.querySelector(".article-chapter-bar");
      const barHeight =
        bar && getComputedStyle(bar).display !== "none" ? bar.offsetHeight : 0;
      const line =
        (nav ? nav.getBoundingClientRect().bottom : 72) +
        barHeight +
        READING_OFFSET;
      let current = null;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) current = heading.id;
      }
      const end = endRef?.current;
      if (end && end.getBoundingClientRect().bottom < line) current = null;
      setActiveId(current);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame = window.requestAnimationFrame(update);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [chapters, endRef]);

  return activeId;
};

const ChapterList = ({ chapters, activeId, onPick }) => (
  <ol className="article-toc-list">
    {chapters.map((chapter, index) => (
      <li key={chapter.id}>
        <a
          href={`#${chapter.id}`}
          className={chapter.id === activeId ? "active" : undefined}
          aria-current={chapter.id === activeId ? "location" : undefined}
          onClick={onPick}
        >
          <span className="article-toc-number" aria-hidden="true">
            {chapterNumber(index)}
          </span>
          {chapter.text}
        </a>
      </li>
    ))}
  </ol>
);

const chaptersShape = PropTypes.arrayOf(
  PropTypes.shape({ id: PropTypes.string, text: PropTypes.string }),
).isRequired;

ChapterList.propTypes = {
  chapters: chaptersShape,
  activeId: PropTypes.string,
  onPick: PropTypes.func,
};

// Side list on wide screens: follows the reader and marks the current chapter.
export const ArticleTocAside = ({ chapters, endRef }) => {
  const activeId = useActiveChapter(chapters, endRef);
  return (
    <nav className="article-toc" aria-label="Chapters">
      <p className="article-toc-title">Chapters</p>
      <ChapterList chapters={chapters} activeId={activeId} />
    </nav>
  );
};

ArticleTocAside.propTypes = {
  chapters: chaptersShape,
  endRef: PropTypes.shape({ current: PropTypes.any }),
};

// Folded list at the top of the article on narrower screens.
export const ArticleTocInline = ({ chapters }) => (
  <details className="article-toc-inline">
    <summary>Chapters</summary>
    <nav aria-label="Chapters">
      <ChapterList chapters={chapters} />
    </nav>
  </details>
);

ArticleTocInline.propTypes = {
  chapters: chaptersShape,
};

// Narrower screens: a slim bar under the navigation names the current
// chapter while the reader is inside the article; it opens the list.
export const ArticleChapterBar = ({ chapters, endRef }) => {
  const activeId = useActiveChapter(chapters, endRef);
  const [open, setOpen] = useState(false);
  const barRef = useRef(null);
  const index = chapters.findIndex((chapter) => chapter.id === activeId);
  const visible = index >= 0;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointer = (event) => {
      if (barRef.current && !barRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div
      ref={barRef}
      className={`article-chapter-bar${visible ? " visible" : ""}`}
      aria-hidden={visible ? undefined : "true"}
    >
      <button
        type="button"
        className="article-chapter-bar-button"
        aria-expanded={open}
        aria-controls="article-chapter-bar-list"
        tabIndex={visible ? 0 : -1}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="article-toc-number" aria-hidden="true">
          {visible ? chapterNumber(index) : ""}
        </span>
        <span className="article-chapter-bar-text">
          {visible ? chapters[index].text : ""}
        </span>
        <span className="article-chapter-bar-chevron" aria-hidden="true" />
      </button>
      {open && visible && (
        <nav
          id="article-chapter-bar-list"
          className="article-chapter-bar-list"
          aria-label="Chapters"
        >
          <ChapterList
            chapters={chapters}
            activeId={activeId}
            onPick={() => setOpen(false)}
          />
        </nav>
      )}
    </div>
  );
};

ArticleChapterBar.propTypes = {
  chapters: chaptersShape,
  endRef: PropTypes.shape({ current: PropTypes.any }),
};
