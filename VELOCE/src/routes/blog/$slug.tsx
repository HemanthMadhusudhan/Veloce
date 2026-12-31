import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { SiteChrome } from "@/components/chrome";
import { getBlogPostBySlug } from "@/lib/blog-posts";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getBlogPostBySlug(params.slug);
    if (!post) {
      throw notFound();
    }
    return { post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) return { meta: [{ title: "Article Not Found — Veloce Wear" }] };
    const url = `https://velocewear.shop/blog/${post.slug}`;
    const articleSchema = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.description,
      image: "https://velocewear.shop/og-image.jpg",
      datePublished: post.publishedAt,
      dateModified: post.publishedAt,
      author: { "@type": "Organization", name: "Veloce Wear", url: "https://velocewear.shop" },
      publisher: {
        "@type": "Organization",
        name: "Veloce Wear",
        logo: { "@type": "ImageObject", url: "https://velocewear.shop/logo.png" },
      },
      mainEntityOfPage: url,
    };
    const breadcrumbSchema = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://velocewear.shop" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://velocewear.shop/blog" },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    };

    return {
      meta: [
        { title: post.metaTitle },
        { name: "description", content: post.description },
        { property: "og:type", content: "article" },
        { property: "og:title", content: post.metaTitle },
        { property: "og:description", content: post.description },
        { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
        { property: "og:url", content: url },
        { name: "twitter:title", content: post.metaTitle },
        { name: "twitter:description", content: post.description },
        { name: "twitter:image", content: "https://velocewear.shop/og-image.jpg" },
      ],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(articleSchema) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbSchema) },
      ],
    };
  },
  component: BlogPost,
});

function BlogPost() {
  const { post } = Route.useLoaderData();

  return (
    <SiteChrome>
      <article className="mx-auto max-w-3xl px-5 pt-6 sm:pt-8 pb-16 sm:px-6">
        <nav aria-label="Breadcrumb" className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#565957] flex items-center gap-2 mb-5">
          <Link to="/" className="hover:text-[#151919]">Home</Link>
          <span>/</span>
          <Link to="/blog" className="hover:text-[#151919]">Blog</Link>
          <span>/</span>
          <span className="text-[#151919] truncate">{post.title}</span>
        </nav>
        <h1 className="text-3xl sm:text-4xl font-display font-bold mb-6 leading-tight">{post.title}</h1>
        <div className="prose prose-lg max-w-none text-muted-foreground">
          <ReactMarkdown>{post.content}</ReactMarkdown>
        </div>
      </article>
    </SiteChrome>
  );
}
