import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronRight, Sparkles, MessageSquare, FileText } from "lucide-react";
import { api, type HelpArticle } from "@/lib/api";
import { askHelper } from "@/lib/helpSearch";
import { ArticleBody } from "@/components/ArticleBody";

export const Route = createFileRoute("/help/$slug")({
  head: () => ({ meta: [{ title: "Help Center — WasteWise" }] }),
  component: ArticlePage,
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const [article, setArticle] = useState<HelpArticle | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setArticle(null);
    setError("");
    api
      .helpArticle(slug)
      .then((a) => {
        setArticle(a);
        document.title = `${a.title} — WasteWise Help`;
        window.scrollTo({ top: 0 });
      })
      .catch((e: Error) => setError(e.message));
  }, [slug]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <nav className="flex items-center gap-1 text-sm text-muted-foreground mb-6" aria-label="Breadcrumb">
        <Link to="/contact" className="hover:text-primary">Help Center</Link>
        {article && (
          <>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>{article.categoryTitle}</span>
          </>
        )}
      </nav>

      {error && (
        <div className="glass rounded-2xl p-8">
          <h1 className="text-2xl font-bold mb-2">{error}</h1>
          <Link to="/contact" className="text-primary hover:underline">Back to the Help Center</Link>
        </div>
      )}
      {!article && !error && <p className="text-muted-foreground">Loading…</p>}

      {article && (
        <div className="grid lg:grid-cols-3 gap-10">
          <article className="lg:col-span-2">
            <h1 className="text-3xl md:text-4xl font-bold leading-tight">{article.title}</h1>
            <p className="text-lg text-muted-foreground mt-3 mb-8">{article.summary}</p>
            <ArticleBody body={article.body} />
          </article>

          <aside className="space-y-4">
            <div className="glass-strong rounded-2xl p-5">
              <div className="font-bold mb-1">Need more help?</div>
              <p className="text-sm text-muted-foreground mb-4">Ask the AI helper about this, or send a message to the team.</p>
              <button
                onClick={() => askHelper(article.title)}
                className="w-full rounded-xl bg-gradient-eco text-primary-foreground shadow-neon px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Ask the AI helper
              </button>
              <Link to="/contact" hash="ticket" className="mt-2 w-full rounded-xl border border-primary/30 px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary/10">
                <MessageSquare className="w-4 h-4" /> Contact us
              </Link>
            </div>

            {article.related.length > 0 && (
              <div className="glass rounded-2xl p-5">
                <div className="font-bold mb-3">Related articles</div>
                <ul className="space-y-3">
                  {article.related.map((r) => (
                    <li key={r.slug}>
                      <Link to="/help/$slug" params={{ slug: r.slug }} className="flex items-start gap-2 text-sm hover:text-primary">
                        <FileText className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                        <span className="font-semibold">{r.title}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
