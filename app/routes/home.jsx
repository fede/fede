import { useRef, useState } from "react";
import { Link, useLoaderData } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Folder,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Menu,
  MousePointer2,
  PawPrint,
  RotateCcw,
  X,
} from "lucide-react";
import { getAllMDXNotes } from "../utils/mdx";
import Walk, { stops } from "../walk";
import { projects } from "../projects";
import "@fontsource-variable/dm-sans";
import "./home.css";

const linkedin = "https://www.linkedin.com/in/federatier/";

export async function loader() {
  return { notes: await getAllMDXNotes() };
}

export const meta = () => [
  { title: "Fede Ratier" },
  {
    name: "description",
    content:
      "Walk with Fede Ratier and his dog from Stockholm to Buenos Aires via SAS Scandinavian Airlines, Klarna and Flybondi.",
  },
];

export default function Home() {
  const { notes } = useLoaderData();
  const dialog = useRef(null);
  const [page, setPage] = useState("Notes");
  const [location, setLocation] = useState(0);
  const [concert, setConcert] = useState(false);
  const [trip, setTrip] = useState(0);
  const [ready, setReady] = useState(false);

  function open(title) {
    setPage(title);
    dialog.current.showModal();
  }

  return (
    <main className="journey" aria-busy={!ready}>
      <div className="walk-loader" role="status" aria-hidden={ready}>
        <span className="loader-paw"><PawPrint aria-hidden="true" /></span>
        Loading the walk…
      </div>
      <Walk
        key={trip}
        location={location}
        onTravel={setLocation}
        concert={concert}
        onVisit={setConcert}
        onReady={setReady}
      />
      <header>
        <button className="identity glass" onClick={() => open("Fede Ratier")}>
          <span className="avatar">
            <PawPrint />
          </span>
          <span>
            Fede Ratier
            <small aria-live="polite">
              <MapPin />
              {concert ? "Sofar Sounds" : stops[location].name}
            </small>
          </span>
        </button>
        <nav>
          <button className="glass" onClick={() => open("Notes")}>
            <BookOpen /> Notes
          </button>
          <button
            className="glass"
            aria-label="Menu"
            onClick={() => open("Fede Ratier")}
          >
            <Menu />
          </button>
        </nav>
      </header>
      {concert ? (
        <button className="experience-link" onClick={() => setConcert(false)}>
          <ArrowLeft /> Back to Stockholm
        </button>
      ) : location === stops.length - 1 ? (
        <a
          className="experience-link"
          href={linkedin}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Linkedin /> Previous experiences <ArrowUpRight />
        </a>
      ) : (
        <footer className="glass">
          <span className="keyboard">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> Move
          </span>
          <MousePointer2 /> <span className="click">Click to walk</span>
          <span className="tap">Tap to walk</span>
        </footer>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <article>
          <button
            className="close"
            aria-label="Close"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
          <h2 id="title">{page}</h2>
          {page === "Notes" ? (
            notes.map((note) => (
              <Link key={note.slug} to={`/note/${note.slug}`}>
                <span>
                  {note.title}
                  <small>
                    {[note.updated, note.tag].filter(Boolean).join(" · ")}
                  </small>
                </span>
                <ArrowUpRight />
              </Link>
            ))
          ) : page === "Side projects" ? (
            <>
              <button onClick={() => setPage("Fede Ratier")}>
                <ArrowLeft /> Back to menu
              </button>
              {Object.values(projects).map(({ href, description }) => (
                <a key={href} className="project-link" href={href} target="_blank" rel="noopener noreferrer">
                  <span>
                    {new URL(href).hostname}
                    <small>{description}</small>
                  </span>
                  <ArrowUpRight />
                </a>
              ))}
            </>
          ) : (
            <>
              <p>
                Hej! I’m Fede. I jump between engineering manager, tech lead and
                product owner.
              </p>
              <button onClick={() => setPage("Side projects")}>
                <Folder /> Side projects <ChevronRight className="submenu-arrow" />
              </button>
              <a href={linkedin}>
                <Linkedin /> LinkedIn
              </a>
              <a href="https://github.com/fede">
                <Github /> GitHub
              </a>
              <a href="mailto:hello@federatier.com">
                <Mail /> hello@federatier.com
              </a>
              <button
                onClick={() => {
                  setLocation(0);
                  setReady(false);
                  setConcert(false);
                  setTrip((n) => n + 1);
                  dialog.current.close();
                }}
              >
                <RotateCcw /> Restart walk
              </button>
            </>
          )}
        </article>
      </dialog>
    </main>
  );
}
