import React, { useMemo, useRef } from "react";
import Layout from "../../components/general/Layout";
import Title from "../../components/general/Title";
import ReactMarkdown from "react-markdown";
import Seo from "../../components/general/Seo";
import Link from "next/link";
import { fetchBlogBySlug, fetchBlogPaths } from "../../lib/strapi";
import FadeInSection from "../../hooks/FadeInSectionClient";
import CopyTextButton from "../../components/06_blog/CopyTextButton";
import {
  ArticleChapterBar,
  ArticleTocAside,
  ArticleTocInline,
  chaptersOf,
  slugify,
  textOf,
} from "../../components/06_blog/ArticleToc";

// Articles with fewer chapters get no list of chapters.
const MIN_CHAPTERS = 3;

const markdownComponents = {
  h2: ({ children }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
  a: ({ href, children }) => {
    const external = href && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        className="blog-inline-link"
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt }) => (
    <img
      src={src}
      alt={alt || ""}
      className={src?.endsWith(".svg") ? "blog-diagram" : undefined}
      width={480}
      height={480}
      loading="lazy"
    />
  ),
};

const BlogTemplate = ({ blog }) => {
  const { content, title, desc, date, updatedAt, category, readingMinutes } =
    blog;
  const bodyRef = useRef(null);
  const chapters = useMemo(() => chaptersOf(content), [content]);
  const withToc = chapters.length >= MIN_CHAPTERS;

  return (
    <Layout darkFooter={false}>
      <Seo
        title={title}
        description={desc}
        type="article"
        publishedTime={date}
        modifiedTime={updatedAt}
      />
      <section className="blog-template">
        <Title as="h1" title={title} />
        <p className="article-meta">
          <time dateTime={date}>{date}</time>
          {category && <span>{category}</span>}
          <span>{readingMinutes} min read</span>
        </p>
        <FadeInSection>
          <div className="section-center">
            <div className={withToc ? "article-layout" : undefined}>
              <article className="blog-content">
                <CopyTextButton sourceRef={bodyRef} title={title} />
                {withToc && <ArticleTocInline chapters={chapters} />}
                <div className="blog-article-body" ref={bodyRef}>
                  <ReactMarkdown components={markdownComponents}>
                    {content}
                  </ReactMarkdown>
                </div>
                <Link href="/blog" className="btn center-btn">
                  <span className="btn">all blogs</span>
                </Link>
              </article>
              {withToc && (
                <ArticleTocAside chapters={chapters} endRef={bodyRef} />
              )}
              {withToc && (
                <ArticleChapterBar chapters={chapters} endRef={bodyRef} />
              )}
            </div>
          </div>
        </FadeInSection>
      </section>
    </Layout>
  );
};

export async function getStaticPaths() {
  const paths = await fetchBlogPaths();
  return { paths, fallback: false };
}

export async function getStaticProps({ params }) {
  const blog = await fetchBlogBySlug(params.slug);

  if (!blog) {
    return { notFound: true };
  }

  // Reading time at about 230 words a minute, without code blocks.
  const words = (blog.content || "")
    .replace(/```[\s\S]*?```/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 230));

  return {
    props: {
      blog: { ...blog, readingMinutes },
    },
  };
}

export default BlogTemplate;
