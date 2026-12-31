import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteChrome } from "@/components/chrome";
import { BLOG_POSTS } from "@/lib/blog-posts";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Veloce Wear Journal — Football Jersey Guides & Kit Culture" },
      {
        name: "description",
        content:
          "Explore sizing guides, player version vs fan edition comparisons, retro kit picks, and custom jersey printing tips for football fans in India.",
      },
      { property: "og:title", content: "Veloce Wear Journal — Football Jersey Guides & Kit Culture" },
      {
        property: "og:description",
        content: "Sizing guides, player version vs fan edition comparisons, retro kit guides & custom printing tips.",
      },
      { property: "og:image", content: "https://velocewear.shop/og-image.jpg" },
      { property: "og:url", content: "https://velocewear.shop/blog" },
    ],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  return (
    <SiteChrome>
      <div className="mx-auto max-w-7xl px-5 pt-6 sm:pt-8 pb-16 sm:px-6">
        <h1 className="text-4xl font-display font-bold mb-4">Veloce Wear Blog</h1>
        <p className="text-muted-foreground mb-12 max-w-2xl">
          Buying guides, sizing tips, retro kit picks, and custom printing advice for football supporters in India and worldwide.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {BLOG_POSTS.map((post) => (
            <Link key={post.slug} to="/blog/$slug" params={{ slug: post.slug }} className="group block">
              <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden mb-4">
                <img
                  src="/og-image.jpg"
                  alt={post.alt}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h2 className="text-lg font-bold group-hover:text-primary transition-colors leading-snug">
                {post.title}
              </h2>
              <p className="text-sm text-muted-foreground mt-2">{post.excerpt}</p>
            </Link>
          ))}
        </div>
      </div>
    </SiteChrome>
  );
}
