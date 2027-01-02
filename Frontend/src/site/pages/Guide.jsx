import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Kinetic from "../motion/Kinetic";
import Reveal from "../motion/Reveal";
import { GUIDES } from "../data/help";
import usePageMeta from "../data/usePageMeta";
import NotFound from "./NotFound";
import "../styles/resources.css";

function GuideBody({ guide }) {
  usePageMeta(guide.title, guide.summary);
  const related = GUIDES.filter((g) => g.audience === guide.audience && g.slug !== guide.slug).slice(0, 3);
  return (
    <article>
      <header className="opening">
        <div className="wrap">
          <Link className="textlink guide__back" to="/resources"><ArrowLeft aria-hidden="true" /> All resources</Link>
          <Kinetic className="display" lines={[guide.title]} />
          <p className="lead">{guide.summary}</p>
        </div>
      </header>
      <div className="wrap guide">
        <ol className="guide__steps">
          {guide.steps.map(([title, text]) => <Reveal as="li" key={title} y={18}><h2>{title}</h2><p>{text}</p></Reveal>)}
        </ol>
        <aside aria-labelledby="related-title">
          <h2 id="related-title" className="sub">Next guides</h2>
          <ul>{related.map((g) => <li key={g.slug}><Link to={`/resources/${g.slug}`}>{g.title}<ArrowRight aria-hidden="true" /></Link></li>)}</ul>
        </aside>
      </div>
    </article>
  );
}

export default function Guide() {
  const { slug } = useParams();
  const guide = GUIDES.find((g) => g.slug === slug);
  return guide ? <GuideBody key={slug} guide={guide} /> : <NotFound />;
}
