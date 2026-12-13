import { defineConfig } from "vitepress";
import llmstxt from "vitepress-plugin-llms";

export const SITE_URL = "https://muhammad-fiaz.github.io/zstd.zig";
export const SITE_NAME = "zstd.zig";
export const SITE_DESCRIPTION =
  "A complete native Zig implementation of Zstandard compression. No C bindings, no dependencies. Supports compression, decompression, streaming, and dictionary-based operations.";

export const GA_ID = "G-6BVYCRK57P";
export const GTM_ID = "GTM-P4M9T8ZR";
export const ADSENSE_CLIENT_ID = "ca-pub-2040560600290490";

export const KEYWORDS =
  "zig, zstd, zstandard, compression, decompression, native, pure-zig, streaming, dictionary, lossless, data-compression, binary";


export default defineConfig({
  lang: "en-US",
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  base: "/zstd.zig/",
  lastUpdated: true,
  // Keep .html URLs: GitHub Pages serves them directly and every canonical
  // URL, sitemap entry, and internal link is generated with the extension.
  cleanUrls: false,

  sitemap: {
    hostname: `${SITE_URL}/`,
  },

  vite: {
    plugins: [llmstxt()],
  },

  head: [
    ["meta", { name: "author", content: "Muhammad Fiaz" }],
    ["meta", { name: "robots", content: "index, follow" }],
    ["meta", { name: "language", content: "English" }],
    ["meta", { name: "revisit-after", content: "7 days" }],
    ["meta", { name: "generator", content: "VitePress" }],

    [
      "meta",
      {
        property: "og:image",
        content: `${SITE_URL}/favicon.svg`,
      },
    ],
    [
      "meta",
      {
        property: "og:image:alt",
        content: "zstd.zig - Native Zig compression library",
      },
    ],
    ["meta", { property: "og:site_name", content: SITE_NAME }],
    ["meta", { property: "og:locale", content: "en_US" }],

    ["meta", { name: "twitter:card", content: "summary" }],
    [
      "meta",
      {
        name: "twitter:image",
        content: `${SITE_URL}/favicon.svg`,
      },
    ],
    [
      "meta",
      {
        name: "twitter:image:alt",
        content: "zstd.zig - Native Zig compression library",
      },
    ],
    ["meta", { name: "twitter:site", content: "@muhammadfiaz_" }],
    ["meta", { name: "twitter:creator", content: "@muhammadfiaz_" }],

    // Canonical URLs are emitted per page in transformPageData.

    ["link", { rel: "icon", type: "image/svg+xml", href: "/zstd.zig/favicon.svg" }],
    ["link", { rel: "icon", type: "image/png", sizes: "32x32", href: "/zstd.zig/favicon.svg" }],

    ["meta", { name: "theme-color", content: "#F7C948" }],
    ["meta", { name: "msapplication-TileColor", content: "#F7C948" }],

    [
      "script",
      {
        async: "",
        src: `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`,
      },
    ],
    [
      "script",
      {},
      `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_ID}');`,
    ],

    ...(GTM_ID
      ? ([
          [
            "script",
            {},
            `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start': new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0], j=d.createElement(s), dl=l!='dataLayer'?'&l='+l:''; j.async=true; j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl; f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`,
          ],
        ] as [string, Record<string, string>, string][])
      : []),

    [
      "script",
      {
        async: "",
        src: `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`,
        crossorigin: "anonymous",
      },
    ],
    // Microsoft Clarity
    [
      "script",
      {},
      `(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
      })(window, document, "clarity", "script", "z5vdzih779");`,
    ],
  ],

  ignoreDeadLinks: [/.*\.zig$/],

  transformHtml(html) {
    const noscript = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;
    return html.replace(/<body([^>]*)>/, `<body$1>\n    ${noscript}`);
  },

  transformPageData(pageData: any) {
    const pageTitle = pageData.title || SITE_NAME;
    const pageDescription = pageData.description || SITE_DESCRIPTION;
    const canonicalUrl = `${SITE_URL}/${pageData.relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, ".html")}`;

    const isHome = pageData.relativePath === "index.md";
    const ogTitle = pageTitle === SITE_NAME ? SITE_NAME : `${pageTitle} | ${SITE_NAME}`;

    pageData.frontmatter.head ??= [];
    pageData.frontmatter.head.push(
      ["link", { rel: "canonical", href: canonicalUrl }],
      ["meta", { property: "og:title", content: ogTitle }],
      ["meta", { property: "og:url", content: canonicalUrl }],
      ["meta", { property: "og:description", content: pageDescription }],
      ["meta", { property: "og:type", content: isHome ? "website" : "article" }],
      ["meta", { name: "twitter:title", content: ogTitle }],
      ["meta", { name: "twitter:description", content: pageDescription }],
      ["meta", { name: "twitter:url", content: canonicalUrl }],
    );

    // Every page supplies its own keyword list; fall back to the site-wide
    // list if a page has not defined one yet.
    const pageKeywords = pageData.frontmatter.keywords ?? KEYWORDS;
    const keywords = Array.isArray(pageKeywords)
      ? pageKeywords.join(", ")
      : String(pageKeywords);
    pageData.frontmatter.head.push([
      "meta",
      { name: "keywords", content: keywords },
    ]);

    const lastUpdated = pageData.lastUpdated
      ? new Date(pageData.lastUpdated).toISOString()
      : new Date().toISOString();

    const graph: any[] = [];

    if (isHome) {
      graph.push({
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
        description: SITE_DESCRIPTION,
        author: {
          "@type": "Person",
          name: "Muhammad Fiaz",
          url: "https://github.com/muhammad-fiaz",
        },
      });
    }

    const authorSchema = {
      "@type": "Person",
      name: "Muhammad Fiaz",
      url: "https://muhammadfiaz.com",
      sameAs: [
        "https://github.com/muhammad-fiaz",
        "https://www.linkedin.com/in/muhammad-fiaz-",
        "https://x.com/muhammadfiaz_",
      ],
    };

    const primarySchema: Record<string, any> = {
      "@type": isHome ? "SoftwareApplication" : "TechArticle",
      name: isHome ? SITE_NAME : pageTitle,
      description: pageDescription,
      url: canonicalUrl,
      image: `${SITE_URL}/favicon.svg`,
      inLanguage: "en-US",
      author: authorSchema,
      publisher: {
        "@type": "Organization",
        name: "zstd.zig",
        url: SITE_URL,
      },
    };

    if (isHome) {
      Object.assign(primarySchema, {
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Cross-platform",
        programmingLanguage: "Zig",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "USD",
        },
        downloadUrl: "https://github.com/muhammad-fiaz/zstd.zig",
        license: "https://opensource.org/licenses/MIT",
        featureList: [
          "Pure Zig implementation",
          "One-shot compression and decompression",
          "Streaming compression and decompression",
          "Dictionary-based compression (Dictionary/DictionaryBuilder)",
          "Frame inspection (isFrame, getFrameHeader, getFrameContentSize, findFrameCompressedSize)",
          "Cross-platform (Linux, Windows, macOS)",
          "Zero external dependencies",
          "Zig 0.17.1+ support",
        ],
      });
    } else {
      const pathParts = pageData.relativePath.split("/");
      const sectionRaw = pathParts.length > 1 ? pathParts[0] : "";
      const section =
        sectionRaw === "api"
          ? "API"
          : sectionRaw
            ? sectionRaw.charAt(0).toUpperCase() + sectionRaw.slice(1)
            : "Documentation";

      Object.assign(primarySchema, {
        headline: pageTitle,
        articleSection: section,
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": canonicalUrl,
        },
        isPartOf: {
          "@type": "WebSite",
          name: SITE_NAME,
          url: SITE_URL,
        },
        dateModified: lastUpdated,
      });
    }
    graph.push(primarySchema);

    if (!isHome) {
      const sectionNames: Record<string, string> = {
        api: "API",
        examples: "Examples",
        guide: "Guide",
      };
      const itemListElement: Record<string, unknown>[] = [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      ];
      const segments = pageData.relativePath
        .replace(/\.md$/, "")
        .split("/")
        .filter(Boolean);
      if (segments[segments.length - 1] === "index") segments.pop();

      let position = 2;
      let sectionPath = "";
      // A section gets its own breadcrumb step only when it has an index page
      // (api/ and examples/ do; guide/ starts directly at its first page).
      for (let i = 0; i < segments.length - 1; i++) {
        sectionPath += `/${segments[i]}`;
        if (segments[i] !== "api" && segments[i] !== "examples") continue;
        itemListElement.push({
          "@type": "ListItem",
          position: position++,
          name: sectionNames[segments[i]] ?? segments[i],
          item: `${SITE_URL}${sectionPath}/`,
        });
      }
      itemListElement.push({
        "@type": "ListItem",
        position,
        name: pageTitle,
        item: canonicalUrl,
      });
      graph.push({ "@type": "BreadcrumbList", itemListElement });
    }

    pageData.frontmatter.head.push([
      "script",
      { type: "application/ld+json" },
      JSON.stringify({
        "@context": "https://schema.org",
        "@graph": graph,
      }),
    ]);
  },

  themeConfig: {
    siteTitle: "zstd.zig",

    outline: {
      level: [2, 3],
      label: "On this page",
    },

    docFooter: {
      prev: "Previous page",
      next: "Next page",
    },

    returnToTopLabel: "Return to top",
    sidebarMenuLabel: "Menu",
    darkModeSwitchLabel: "Appearance",
    lightModeSwitchTitle: "Switch to light mode",
    darkModeSwitchTitle: "Switch to dark mode",
    langMenuLabel: "Language",
    externalLinkIcon: true,

    nav: [
      { text: "Home", link: "/" },
      { text: "Guide", link: "/guide/getting-started" },
      { text: "API", link: "/api/" },
      { text: "Examples", link: "/examples/" },
      { text: "Security", link: "https://github.com/muhammad-fiaz/zstd.zig/blob/main/SECURITY.md" },
      {
        text: "Support",
        items: [
          {
            text: "Sponsor",
            link: "https://github.com/sponsors/muhammad-fiaz",
          },
          { text: "Donate", link: "https://pay.muhammadfiaz.com" },
        ],
      },
      { text: "GitHub", link: "https://github.com/muhammad-fiaz/zstd.zig" },
    ],

    sidebar: [
      {
        text: "Guide",
        items: [
          { text: "Getting Started", link: "/guide/getting-started" },
          { text: "Installation", link: "/guide/installation" },
          { text: "Compression", link: "/guide/compression" },
          { text: "Decompression", link: "/guide/decompression" },
          { text: "Streaming", link: "/guide/streaming" },
          { text: "Dictionaries", link: "/guide/dictionaries" },
        ],
      },
      {
        text: "API Reference",
        items: [
          { text: "Overview", link: "/api/" },
          { text: "CompressionOptions", link: "/api/compress-options" },
          { text: "DecompressionOptions", link: "/api/decompress-options" },
          { text: "CompressionContext", link: "/api/compressor" },
          { text: "DecompressionContext", link: "/api/decompressor" },
          { text: "StreamingCompressor", link: "/api/stream-compressor" },
          { text: "StreamingDecompressor", link: "/api/stream-decompressor" },
          { text: "Dictionary / DictionaryBuilder", link: "/api/dict" },
          { text: "FrameHeader", link: "/api/frame" },
          { text: "Strategy", link: "/api/clevel" },
          { text: "Constants", link: "/api/constants" },
          { text: "Errors", link: "/api/errors" },
        ],
      },
      {
        text: "Examples",
        items: [
          { text: "Overview", link: "/examples/" },
          { text: "Basic Compression", link: "/examples/basic_compression" },
          { text: "Custom Level", link: "/examples/custom_level" },
          { text: "Advanced Params", link: "/examples/advanced_params" },
          { text: "Custom Strategy", link: "/examples/custom_strategy" },
          { text: "Compression Bound", link: "/examples/compression_bound" },
          { text: "Window Limit", link: "/examples/window_limit" },
          { text: "Frame Iteration", link: "/examples/frame_iteration" },
          { text: "Long-Distance Matching", link: "/examples/long_distance_matching" },
          { text: "Parallel Compression", link: "/examples/parallel_compression" },
          { text: "Dictionary Compression", link: "/examples/dictionary_compression" },
          { text: "Dictionary Training", link: "/examples/dictionary_training" },
          { text: "Prepared Dictionary", link: "/examples/prepared_dictionary" },
          { text: "Streaming Compression", link: "/examples/streaming_compression" },
          { text: "Streaming Decompression", link: "/examples/streaming_decompression" },
          { text: "Custom Allocator", link: "/examples/custom_allocator" },
          { text: "Error Handling", link: "/examples/error_handling" },
          { text: "Legacy Decompression", link: "/examples/legacy_decompression" },
          { text: "File Compression", link: "/examples/file_compression" },
          { text: "Explicit IO Streaming", link: "/examples/explicit_io_streaming" },
          { text: "Explicit IO Pipeline", link: "/examples/explicit_io_pipeline" },
          { text: "Large File Compression", link: "/examples/large_file_compression" },
        ],
      },
    ],

    socialLinks: [
      { icon: "github", link: "https://github.com/muhammad-fiaz/zstd.zig" },
    ],

    footer: {
      message: "Released under the MIT License.",
      copyright: "Copyright © 2026 Muhammad Fiaz",
    },

    search: {
      provider: "local",
    },

    editLink: {
      pattern:
        "https://github.com/muhammad-fiaz/zstd.zig/edit/main/docs/:path",
      text: "Edit this page on GitHub",
    },

    lastUpdated: {
      text: "Last updated",
      formatOptions: {
        dateStyle: "medium",
        timeStyle: "short",
      },
    },
  },
});
