// Shows a help article's text. Format (written in database/help_articles.sql):
// a blank line starts a paragraph, "- " starts a bullet, "## " starts a heading.
export function ArticleBody({ body }: { body: string }) {
  const blocks = body.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-foreground/90">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        const out: React.ReactNode[] = [];
        let bullets: string[] = [];
        const flush = () => {
          if (bullets.length) {
            out.push(
              <ul key={`u${out.length}`} className="space-y-2 pl-1">
                {bullets.map((b, j) => (
                  <li key={j} className="flex gap-3">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>,
            );
            bullets = [];
          }
        };
        let para: string[] = [];
        const flushPara = () => {
          if (para.length) out.push(<p key={`p${out.length}`}>{para.join(" ")}</p>);
          para = [];
        };
        for (const line of lines) {
          if (line.startsWith("## ")) {
            flushPara();
            flush();
            out.push(<h2 key={`h${out.length}`} className="text-lg font-bold pt-2">{line.slice(3)}</h2>);
          } else if (line.startsWith("- ")) {
            flushPara();
            bullets.push(line.slice(2));
          } else {
            flush();
            para.push(line);
          }
        }
        flushPara();
        flush();
        return <div key={i} className="space-y-3">{out}</div>;
      })}
    </div>
  );
}
