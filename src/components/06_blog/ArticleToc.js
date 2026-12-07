import React, { useEffect, useState } from "react";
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

const ChapterList = ({ chapters, activeId }) => (
  <ol className="article-toc-list">
    {chapters.map((chapter, index) => (
      <li key={chapter.id}>
        <a
          href={`#${chapter.id}`}
          className={chapter.id === activeId ? "active" : undefined}
          aria-current={chapter.id === activeId ? "location" : undefined}
        >
          <span className="article-toc-number" aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          {chapter.text}
        </a>
      </li>
    ))}
  </ol>
);

ChapterList.propTypes = {
  chapters: PropTypes.arrayOf(
    PropTypes.shape({ id: PropTypes.string, text: PropTypes.string }),
  ).isRequired,
  activeId: PropTypes.string,
};

// Side list on wide screens: follows the reader and marks the current chapter.
export const ArticleTocAside = ({ chapters }) => {
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    const headings = chapters
      .map((chapter) => document.getElementById(chapter.id))
      .filter(Boolean);
    if (!headings.length || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    const pick = () => {
      // The current chapter is the last one whose heading has passed the
      // upper third of the window.
      const line = window.innerHeight / 3;
      let current = headings[0].id;
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top <= line) current = heading.id;
      }
      setActiveId(current);
    };
    const observer = new IntersectionObserver(pick, {
      rootMargin: "0px 0px -66% 0px",
    });
    // The observer reports every heading once right away, which sets the
    // first state without a synchronous update here.
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [chapters]);

  return (
    <nav className="article-toc" aria-label="Chapters">
      <p className="article-toc-title">Chapters</p>
      <ChapterList chapters={chapters} activeId={activeId} />
    </nav>
  );
};

ArticleTocAside.propTypes = {
  chapters: ChapterList.propTypes.chapters,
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
  chapters: ChapterList.propTypes.chapters,
};
