import { useLoaderData, Link } from "react-router";
import { ArrowLeft } from "lucide-react";
import "@fontsource-variable/dm-sans";
import { getMDXNote } from "../../utils/mdx";

export async function loader({ params }) {
  const { slug } = params;

  if (!slug) {
    throw new Response("Note not found", { status: 404 });
  }

  const note = await getMDXNote(slug);

  if (!note) {
    throw new Response("Note not found", { status: 404 });
  }

  return { note };
}

export default function NoteSlug() {
  const { note } = useLoaderData();

  return (
    <main className="note-page">
      <meta name="description" content={note.description} />
      <title>{`${note.title} - Fede Ratier`}</title>
      <article className="note-card">
        <header>
          <Link to="/">
            <ArrowLeft size={19} /> Back home
          </Link>
          <time dateTime={note.updated}>
            {new Date(note.updated).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </header>
        <div
          className="prose-content"
          dangerouslySetInnerHTML={{
            __html: note.compiledSource || note.content,
          }}
        />
      </article>
    </main>
  );
}
