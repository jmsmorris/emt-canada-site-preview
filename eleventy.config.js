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

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["html", "njk"],
    htmlTemplateEngine: "njk",
  };
}
