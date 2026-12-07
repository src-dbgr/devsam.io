import React from "react";
import Layout from "../components/general/Layout";
import Projects from "../components/05_projects/Projects";
import Seo from "../components/general/Seo";
import { fetchProjects } from "../lib/strapi";

const ProjectsPage = ({ projects }) => {
  return (
    <Layout darkFooter={false}>
      <Seo
        title="Projects"
        description="Samuel IT - Production and personal IT projects."
      />
      <section className="projects-page">
        <Projects projects={projects} title="all projects" titleAs="h1" />
      </section>
    </Layout>
  );
};

export async function getStaticProps() {
  const projects = await fetchProjects();

  return {
    props: {
      projects,
    },
  };
}

export default ProjectsPage;