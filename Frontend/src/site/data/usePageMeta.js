import { useEffect } from "react";

/** Sets the document title and description for the current page. */
export default function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | TrackTNP` : "TrackTNP | Campus placements on one track";
    if (!description) return;
    let tag = document.querySelector('meta[name="description"]');
    if (!tag) {
      tag = document.createElement("meta");
      tag.name = "description";
      document.head.append(tag);
    }
    tag.content = description;
  }, [title, description]);
}
