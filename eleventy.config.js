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

  // The Team screen entry with this name (case and spacing ignored), or null.
  eleventyConfig.addFilter("teamMember", (team, name) => {
    const n = String(name || "").trim().toLowerCase();
    return (n && (team || []).find((m) => String(m.name).trim().toLowerCase() === n)) || null;
  });

  // ---------- Search-engine data shared across pages ----------
  const SITE = "https://www.emtcanada.ca/";
  const ORG_ID = SITE + "#organization";
  const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
  const phoneE164 = (p) => { const d = String(p).replace(/\D/g, ""); return d.length === 10 ? `+1-${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : p; };

  // Page address of a provider's location page: "Kitchener" -> "first-aid-courses-kitchener".
  const areaSlug = (p) => `first-aid-courses-${slug(p.city)}`;
  eleventyConfig.addFilter("areaSlug", areaSlug);

  // A provider location as a LocalBusiness that belongs to the EMT Canada network.
  const placeSchema = (p) => ({
    "@type": "LocalBusiness",
    "@id": `${SITE}${areaSlug(p)}#location`,
    name: p.name,
    url: `${SITE}${areaSlug(p)}`,
    ...(p.website ? { sameAs: [p.website] } : {}),
    telephone: phoneE164(p.phone),
    address: { "@type": "PostalAddress", streetAddress: p.street, addressLocality: p.city, addressRegion: "ON", postalCode: p.postal_code, addressCountry: "CA" },
    geo: { "@type": "GeoCoordinates", latitude: Number(p.latitude), longitude: Number(p.longitude) },
    ...(p.area ? { areaServed: p.area } : {}),
    memberOf: { "@id": ORG_ID },
  });

  eleventyConfig.addFilter("orgSchema", ({ site, menus, providers }) =>
    json({
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      "@id": ORG_ID,
      name: "EMT Canada (Emergency Medical Training Canada Inc.)",
      alternateName: "EMT Canada",
      url: SITE,
      logo: SITE + "emt-canada-logo.png",
      description: "WSIB-approved provider of Basic and Intermediate First Aid in Ontario, with CPR/AED courses and the Preparamedicine program, taught through local affiliate providers.",
      email: site.email,
      telephone: phoneE164(site.phone),
      address: { "@type": "PostalAddress", streetAddress: "116 Reiner Cres", addressLocality: "Wellesley", addressRegion: "ON", postalCode: "N0B 2T0", addressCountry: "CA" },
      areaServed: { "@type": "State", name: "Ontario" },
      sameAs: (menus.social || []).map((s) => s.url).filter(Boolean),
      member: (providers || []).map((p) => ({ "@id": `${SITE}${areaSlug(p)}#location`, "@type": "LocalBusiness", name: p.name })),
    })
  );

  eleventyConfig.addFilter("placeSchema", (p) => json({ "@context": "https://schema.org", ...placeSchema(p) }));

  // A course, tied to the organization; "locations" adds where it is taught.
  eleventyConfig.addFilter("courseSchema", (c, providers) =>
    json({
      "@context": "https://schema.org",
      "@type": "Course",
      name: c.name,
      ...(c.alternateName ? { alternateName: c.alternateName } : {}),
      description: c.description,
      url: SITE + c.path,
      inLanguage: "en-CA",
      provider: { "@id": ORG_ID },
      ...(c.duration ? { timeRequired: c.duration } : {}),
      ...(providers ? { contentLocation: providers.map((p) => ({ "@id": `${SITE}${areaSlug(p)}#location` })) } : {}),
    })
  );

  // Towns whose nearest provider is this one, nearest first, within maxKm.
  const km = (a, b) => { const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  eleventyConfig.addFilter("townsServed", (towns, p, providers, maxKm = 80) =>
    (towns || [])
      .map((t) => {
        const ds = providers.map((q) => ({ q, d: km([t[1], t[2]], [Number(q.latitude), Number(q.longitude)]) })).sort((a, b) => a.d - b.d);
        return { name: t[0], d: ds[0].d, nearest: ds[0].q.name };
      })
      .filter((t) => t.nearest === p.name && t.d <= maxKm && t.name.toLowerCase() !== String(p.city).toLowerCase())
      .sort((a, b) => a.d - b.d)
      .map((t) => t.name)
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
