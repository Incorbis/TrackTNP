import Hero from "../sections/Hero";
import Manifesto from "../sections/Manifesto";
import Explorer from "../sections/Explorer";
import Journey from "../sections/Journey";
import RoleMap from "../sections/RoleMap";
import Board from "../sections/Board";
import Showcase from "../sections/Showcase";
import FaqPreview from "../sections/FaqPreview";
import ClosingCall from "../layout/ClosingCall";
import usePageMeta from "../data/usePageMeta";
import "../styles/home.css";

export default function Home() {
  usePageMeta("", "TrackTNP runs campus placements for colleges: student records, recruitment drives, rounds, results and offer letters on one track.");
  return (
    <>
      <Hero />
      <Manifesto />
      <Explorer />
      <Journey />
      <RoleMap />
      <Board />
      <Showcase />
      <FaqPreview />
      <ClosingCall
        lines={["Put your next", "season on track."]}
        text="Tell us how your placement cell works today and we will walk you through TrackTNP."
        primary={{ to: "/contact", label: "Talk to us" }}
        secondary={{ to: "/login", label: "Sign in" }}
      />
    </>
  );
}
