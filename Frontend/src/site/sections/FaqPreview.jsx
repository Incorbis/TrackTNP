import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FAQS } from "../data/help";
import Accordion from "../ui/Accordion";

export default function FaqPreview() {
  return (
    <section className="section view view--balanced" aria-labelledby="faq-title">
      <div className="wrap split">
        <div className="split__stick">
          <h2 id="faq-title" className="display">Good questions</h2>
          <Link className="textlink" to="/resources">All guides and FAQs <ArrowRight aria-hidden="true" /></Link>
        </div>
        <Accordion items={[FAQS[0], FAQS[1], FAQS[5], FAQS[7]]} firstOpen />
      </div>
    </section>
  );
}
