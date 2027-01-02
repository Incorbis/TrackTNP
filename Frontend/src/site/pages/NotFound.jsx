import Kinetic from "../motion/Kinetic";
import Button from "../ui/Button";
import usePageMeta from "../data/usePageMeta";

export default function NotFound() {
  usePageMeta("Page not found");
  return (
    <section className="opening view view--hero view--fold">
      <div className="wrap">
        <Kinetic lines={["This track", { text: "ends here.", blue: true }]} />
        <p className="lead">The page you asked for doesn&rsquo;t exist or has moved.</p>
        <div className="btn-row"><Button to="/" arrow>Go home</Button><Button to="/resources" variant="quiet">Search resources</Button></div>
      </div>
    </section>
  );
}
