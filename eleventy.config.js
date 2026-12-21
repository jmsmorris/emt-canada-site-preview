// Builds the site from src/ into _site/.
// Pages stay as .html files; Nunjucks fills in the shared header, footer and
// any content the client edits in Pages CMS (src/_data/*.json).
export default function (eleventyConfig) {
  for (const path of [
    "src/images",
    "src/pages",
    "src/*.css",
    "src/site.js",
    "src/emt-canada-logo.png",
    "src/llms.txt",
    "src/robots.txt",
    "src/sitemap.xml",
  ]) {
    eleventyConfig.addPassthroughCopy(path);
  }

  // Phone numbers for tel: links: "(705) 363-0819" -> "7053630819".
  eleventyConfig.addFilter("digits", (value) => String(value).replace(/\D/g, ""));

  // Website link text: "http://www.example.ca/" -> "www.example.ca".
  eleventyConfig.addFilter("hostname", (url) => String(url).replace(/^https?:\/\//, "").replace(/\/$/, ""));

  // Plain text from CMS HTML, for search-engine data.
  const ENTITIES = { rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", amp: "&", nbsp: " ", mdash: "—", ndash: "–", "#39": "'", quot: '"' };
  const plain = (h) =>
    String(h ?? "").replace(/<[^>]+>/g, "").replace(/&(\w+|#39);/g, (m, e) => ENTITIES[e] ?? m).replace(/\s+/g, " ").trim();

  // FAQPage structured data built from a list of {question, answer}.
  eleventyConfig.addFilter("faqSchema", (faq) =>
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: (faq || []).map((q) => ({
        "@type": "Question",
        name: plain(q.question),
        acceptedAnswer: { "@type": "Answer", text: plain(q.answer) },
      })),
    }).replace(/</g, "\\u003c")
  );

  // Course-time placeholders such as {basic online} or {intermediate in person}.
  const TIME_KEYS = { online: "online", "blended in person": "blended_in_person", "in person": "in_person" };
  eleventyConfig.addFilter("courseTimes", (text, firstaid) =>
    String(text ?? "").replace(/\{(basic|intermediate) (online|blended in person|in person)\}/gi, (m, c, k) =>
      firstaid?.[c.toLowerCase()]?.[TIME_KEYS[k.toLowerCase()]] ?? m
    )
  );

  // "2026-11-29" -> "November 29, 2026".
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  eleventyConfig.addFilter("longDate", (d) => {
    const [y, m, day] = String(d).slice(0, 10).split("-").map(Number);
    return `${MONTHS[m - 1]} ${day}, ${y}`;
  });

  // "Shift coverage planner" -> "shift coverage planner"; leaves "CPR ..." alone.
  eleventyConfig.addFilter("lcfirst", (s) => (/^[A-Z]{2}/.test(s) ? s : String(s).charAt(0).toLowerCase() + String(s).slice(1)));

  // Provider list in the shape the nearest-provider tool in site.js reads.
  eleventyConfig.addFilter("nearProviders", (providers) =>
    JSON.stringify(
      providers.map((p) => ({
        name: p.name,
        address: `${p.street}, ${p.city}`,
        at: [Number(p.latitude), Number(p.longitude)],
        area: p.area,
        phone: p.phone,
        city: p.city,
        website: p.website || "",
        booking: p.booking || {},
      }))
    ).replace(/</g, "\\u003c")
  );

  // Booking links for one course ("basic", "intermediate", "cpr" or "wilderness").
  // A provider's own link for that course wins; with fallback on, its website stands in.
  eleventyConfig.addFilter("bookingRows", (providers, course, fallback) =>
    (providers || [])
      .map((p) => {
        const direct = (p.booking && p.booking[course]) || "";
        return { name: p.name, city: p.city, url: direct || (fallback ? p.website || "" : ""), direct: Boolean(direct) };
      })
      .filter((r) => r.url)
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["html", "njk"],
    htmlTemplateEngine: "njk",
  };
}
