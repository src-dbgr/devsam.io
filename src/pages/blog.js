import React from "react";
import Layout from "../components/general/Layout";
import Seo from "../components/general/Seo";
import Title from "../components/general/Title";
import Blog from "../components/06_blog/Blog";
import { fetchBlogs } from "../lib/strapi";

const BlogPage = ({ blogs }) => {
  return (
    <Layout darkFooter={true}>
      <Seo
        title="Blog"
        description="Articles on software architecture, application security, AI agents and the web platform."
      />
      <section className="blog-page">
        <Title as="h1" title="All Blog Articles" />
        <div className="section-center blogs-center">
          {blogs.map((blog) => {
            return <Blog key={blog.documentId} headingLevel={2} {...blog} />;
          })}
        </div>
      </section>
    </Layout>
  );
};

export async function getStaticProps() {
  const blogs = await fetchBlogs();

  return {
    props: {
      blogs,
    },
  };
}

export default BlogPage;