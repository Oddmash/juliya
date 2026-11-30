"use client";

import { useState } from "react";
import { JuliyaScope } from "@oddmash/juliya/react";
import { config } from "./config.mjs";

export const Matrix = ({ html, children }) => {
  const [enhanced, setEnhanced] = useState(true);
  return <section>
    <button id="toggle-scope" type="button" onClick={() => setEnhanced(value => !value)}>
      {enhanced ? "Disable scope" : "Enable scope"}
    </button>
    {enhanced
      ? <JuliyaScope as="article" id="owned-article" html={html} config={config} />
      : <article id="owned-article" dangerouslySetInnerHTML={{ __html: html }} />}
    <section id="interactive-mdx">{children}</section>
  </section>;
};

