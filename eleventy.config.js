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

  // Provider list in the shape the nearest-provider tool in site.js reads.
  eleventyConfig.addFilter("nearProviders", (providers) =>
    JSON.stringify(
      providers.map((p) => ({
        name: p.name,
        address: `${p.street}, ${p.city}`,
        at: [Number(p.latitude), Number(p.longitude)],
        area: p.area,
        phone: p.phone,
      }))
    ).replace(/</g, "\\u003c")
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["html", "njk"],
    htmlTemplateEngine: "njk",
  };
}
