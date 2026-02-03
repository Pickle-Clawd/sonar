import { ScanResult, Finding, Grade } from "./types";

function gradeFromScore(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

// ─── Tech Stack Scanner ────────────────────────────────────────────────

export function scanTechStack(
  html: string,
  headers: Record<string, string>
): ScanResult {
  const findings: Finding[] = [];
  let detections = 0;

  // Framework detection
  const frameworks: [string, RegExp | ((h: string, hd: Record<string, string>) => boolean)][] = [
    ["Next.js", (h) => h.includes("__next") || h.includes("_next/static")],
    ["React", (h) => h.includes("react") || h.includes("__NEXT_DATA__") || h.includes("reactroot")],
    ["Vue.js", (h) => h.includes("__vue") || h.includes("vue.") || h.includes("v-cloak")],
    ["Angular", (h) => h.includes("ng-version") || h.includes("ng-app")],
    ["Svelte", (h) => h.includes("svelte") || h.includes("__svelte")],
    ["WordPress", (h) => h.includes("wp-content") || h.includes("wp-includes")],
    ["Gatsby", (h) => h.includes("gatsby") || h.includes("___gatsby")],
    ["Nuxt", (h) => h.includes("__nuxt") || h.includes("nuxt")],
  ];

  for (const [name, test] of frameworks) {
    const detected = typeof test === "function" ? test(html, headers) : test.test(html);
    if (detected) {
      findings.push({ label: "Framework", value: name, status: "info" });
      detections++;
    }
  }
  if (detections === 0) {
    findings.push({ label: "Framework", value: "Not detected", status: "info" });
  }

  // CDN detection
  const cdns: [string, RegExp][] = [
    ["Cloudflare", /cloudflare|cf-ray/i],
    ["Fastly", /fastly/i],
    ["AWS CloudFront", /cloudfront/i],
    ["Vercel Edge", /vercel/i],
    ["Akamai", /akamai/i],
    ["Netlify", /netlify/i],
  ];
  const headerStr = JSON.stringify(headers).toLowerCase();
  for (const [name, pattern] of cdns) {
    if (pattern.test(html) || pattern.test(headerStr)) {
      findings.push({ label: "CDN", value: name, status: "info" });
      detections++;
    }
  }

  // Analytics
  const analytics: [string, RegExp][] = [
    ["Google Analytics", /google-analytics|googletagmanager|gtag|ga\.js|analytics\.js/i],
    ["Facebook Pixel", /fbevents|facebook.*pixel/i],
    ["Hotjar", /hotjar/i],
    ["Segment", /segment\.com|analytics\.min\.js/i],
    ["Plausible", /plausible/i],
    ["Fathom", /usefathom/i],
  ];
  for (const [name, pattern] of analytics) {
    if (pattern.test(html)) {
      findings.push({ label: "Analytics", value: name, status: "info" });
      detections++;
    }
  }

  // CSS Frameworks
  const cssFrameworks: [string, RegExp][] = [
    ["Tailwind CSS", /tailwind/i],
    ["Bootstrap", /bootstrap/i],
    ["Bulma", /bulma/i],
    ["Material UI", /mui|material-ui/i],
  ];
  for (const [name, pattern] of cssFrameworks) {
    if (pattern.test(html)) {
      findings.push({ label: "CSS Framework", value: name, status: "info" });
      detections++;
    }
  }

  // Fonts
  const fontMatches = html.match(/fonts\.googleapis\.com\/css2?\?family=([^"&]+)/g);
  if (fontMatches) {
    const families = fontMatches
      .map((m) => {
        const match = m.match(/family=([^"&]+)/);
        return match ? decodeURIComponent(match[1]).replace(/\+/g, " ").split(":")[0] : null;
      })
      .filter(Boolean);
    const unique = Array.from(new Set(families));
    for (const font of unique.slice(0, 3)) {
      findings.push({ label: "Google Font", value: font!, status: "info" });
    }
  }

  const score = Math.min(100, 50 + detections * 10);
  return {
    category: "tech",
    title: "Tech Stack",
    grade: gradeFromScore(score),
    score,
    findings,
  };
}

// ─── Performance Scanner ───────────────────────────────────────────────

export function scanPerformance(
  html: string,
  headers: Record<string, string>,
  fetchTimeMs: number
): ScanResult {
  const findings: Finding[] = [];
  let score = 100;

  // Page weight estimate
  const sizeKB = Math.round(Buffer.byteLength(html, "utf-8") / 1024);
  findings.push({
    label: "HTML Size",
    value: `${sizeKB} KB`,
    status: sizeKB > 200 ? "bad" : sizeKB > 100 ? "warning" : "good",
  });
  if (sizeKB > 200) score -= 20;
  else if (sizeKB > 100) score -= 10;

  // TTFB
  findings.push({
    label: "Time to First Byte",
    value: `${fetchTimeMs}ms`,
    status: fetchTimeMs > 2000 ? "bad" : fetchTimeMs > 800 ? "warning" : "good",
  });
  if (fetchTimeMs > 2000) score -= 25;
  else if (fetchTimeMs > 800) score -= 10;

  // Render-blocking resources
  const blockingScripts = (html.match(/<script(?![^>]*(?:async|defer))[^>]*src=/gi) || []).length;
  findings.push({
    label: "Render-Blocking Scripts",
    value: `${blockingScripts} found`,
    status: blockingScripts > 3 ? "bad" : blockingScripts > 0 ? "warning" : "good",
  });
  if (blockingScripts > 3) score -= 15;
  else if (blockingScripts > 0) score -= 5;

  // Images without dimensions / lazy loading
  const imgTags = html.match(/<img[^>]*>/gi) || [];
  const imgsWithoutAlt = imgTags.filter((t) => !t.includes("loading=")).length;
  const totalImages = imgTags.length;
  findings.push({
    label: "Images",
    value: `${totalImages} total, ${imgsWithoutAlt} without lazy loading`,
    status: imgsWithoutAlt > 5 ? "bad" : imgsWithoutAlt > 0 ? "warning" : "good",
  });
  if (imgsWithoutAlt > 5) score -= 10;

  // Compression
  const encoding = headers["content-encoding"] || "";
  const compressed = encoding.includes("gzip") || encoding.includes("br") || encoding.includes("deflate");
  findings.push({
    label: "Compression",
    value: compressed ? encoding : "Not detected",
    status: compressed ? "good" : "warning",
  });
  if (!compressed) score -= 10;

  // Inline scripts/styles count
  const inlineScripts = (html.match(/<script(?![^>]*src)[^>]*>/gi) || []).length;
  const inlineStyles = (html.match(/<style[^>]*>/gi) || []).length;
  findings.push({
    label: "Inline Resources",
    value: `${inlineScripts} scripts, ${inlineStyles} styles`,
    status: inlineScripts + inlineStyles > 10 ? "warning" : "good",
  });
  if (inlineScripts + inlineStyles > 10) score -= 5;

  return {
    category: "performance",
    title: "Performance",
    grade: gradeFromScore(Math.max(0, score)),
    score: Math.max(0, score),
    findings,
  };
}

// ─── Security Scanner ──────────────────────────────────────────────────

export function scanSecurity(
  html: string,
  headers: Record<string, string>,
  url: string
): ScanResult {
  const findings: Finding[] = [];
  let score = 100;

  // HTTPS
  const isHttps = url.startsWith("https://");
  findings.push({
    label: "HTTPS",
    value: isHttps ? "Enabled" : "Not enabled",
    status: isHttps ? "good" : "bad",
  });
  if (!isHttps) score -= 30;

  // HSTS
  const hsts = headers["strict-transport-security"] || "";
  findings.push({
    label: "HSTS",
    value: hsts || "Not set",
    status: hsts ? "good" : "warning",
  });
  if (!hsts) score -= 10;

  // CSP
  const csp = headers["content-security-policy"] || "";
  findings.push({
    label: "Content Security Policy",
    value: csp ? "Present" : "Not set",
    status: csp ? "good" : "warning",
  });
  if (!csp) score -= 15;

  // X-Frame-Options
  const xfo = headers["x-frame-options"] || "";
  findings.push({
    label: "X-Frame-Options",
    value: xfo || "Not set",
    status: xfo ? "good" : "warning",
  });
  if (!xfo) score -= 10;

  // X-Content-Type-Options
  const xcto = headers["x-content-type-options"] || "";
  findings.push({
    label: "X-Content-Type-Options",
    value: xcto || "Not set",
    status: xcto ? "good" : "warning",
  });
  if (!xcto) score -= 5;

  // Referrer Policy
  const rp = headers["referrer-policy"] || "";
  findings.push({
    label: "Referrer Policy",
    value: rp || "Not set",
    status: rp ? "good" : "info",
  });
  if (!rp) score -= 5;

  // Mixed content
  const httpResources = (html.match(/(?:src|href)=["']http:\/\//gi) || []).length;
  findings.push({
    label: "Mixed Content",
    value: httpResources > 0 ? `${httpResources} HTTP resources` : "None detected",
    status: httpResources > 0 ? "bad" : "good",
  });
  if (httpResources > 0) score -= 15;

  return {
    category: "security",
    title: "Security",
    grade: gradeFromScore(Math.max(0, score)),
    score: Math.max(0, score),
    findings,
  };
}

// ─── SEO Scanner ───────────────────────────────────────────────────────

export function scanSEO(html: string): ScanResult {
  const findings: Finding[] = [];
  let score = 100;

  // Title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim() : "";
  findings.push({
    label: "Title Tag",
    value: title ? `"${title.slice(0, 60)}"` : "Missing",
    status: title ? (title.length > 60 ? "warning" : "good") : "bad",
  });
  if (!title) score -= 15;

  // Meta description
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i);
  const desc = descMatch ? descMatch[1] : "";
  findings.push({
    label: "Meta Description",
    value: desc ? `${desc.length} chars` : "Missing",
    status: desc ? (desc.length > 160 ? "warning" : "good") : "bad",
  });
  if (!desc) score -= 15;

  // Open Graph
  const ogTags = (html.match(/<meta[^>]*property=["']og:/gi) || []).length;
  findings.push({
    label: "Open Graph Tags",
    value: `${ogTags} found`,
    status: ogTags >= 3 ? "good" : ogTags > 0 ? "warning" : "bad",
  });
  if (ogTags === 0) score -= 10;

  // Canonical
  const canonical = /<link[^>]*rel=["']canonical["']/i.test(html);
  findings.push({
    label: "Canonical URL",
    value: canonical ? "Present" : "Missing",
    status: canonical ? "good" : "warning",
  });
  if (!canonical) score -= 5;

  // Headings
  const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
  findings.push({
    label: "H1 Tags",
    value: `${h1Count} found`,
    status: h1Count === 1 ? "good" : h1Count === 0 ? "bad" : "warning",
  });
  if (h1Count !== 1) score -= 10;

  // Structured data
  const hasJsonLd = html.includes("application/ld+json");
  const hasMicrodata = /itemscope|itemprop/i.test(html);
  findings.push({
    label: "Structured Data",
    value: hasJsonLd ? "JSON-LD" : hasMicrodata ? "Microdata" : "None detected",
    status: hasJsonLd || hasMicrodata ? "good" : "warning",
  });
  if (!hasJsonLd && !hasMicrodata) score -= 5;

  // Viewport
  const viewport = /<meta[^>]*name=["']viewport["']/i.test(html);
  findings.push({
    label: "Viewport Meta",
    value: viewport ? "Present" : "Missing",
    status: viewport ? "good" : "bad",
  });
  if (!viewport) score -= 10;

  // Language
  const lang = /<html[^>]*lang=["']([^"']*)["']/i.test(html);
  findings.push({
    label: "Language Attribute",
    value: lang ? "Present" : "Missing",
    status: lang ? "good" : "warning",
  });
  if (!lang) score -= 5;

  return {
    category: "seo",
    title: "SEO",
    grade: gradeFromScore(Math.max(0, score)),
    score: Math.max(0, score),
    findings,
  };
}

// ─── Accessibility Scanner ─────────────────────────────────────────────

export function scanAccessibility(html: string): ScanResult {
  const findings: Finding[] = [];
  let score = 100;

  // Alt text
  const imgTags = html.match(/<img[^>]*>/gi) || [];
  const totalImgs = imgTags.length;
  const withAlt = imgTags.filter((t) => /alt=["'][^"']*["']/i.test(t)).length;
  const emptyAlt = imgTags.filter((t) => /alt=["']\s*["']/i.test(t)).length;
  findings.push({
    label: "Image Alt Text",
    value:
      totalImgs === 0
        ? "No images found"
        : `${withAlt}/${totalImgs} have alt (${emptyAlt} empty)`,
    status:
      totalImgs === 0
        ? "good"
        : withAlt === totalImgs
          ? "good"
          : withAlt > totalImgs / 2
            ? "warning"
            : "bad",
  });
  if (totalImgs > 0 && withAlt < totalImgs) score -= 15;

  // ARIA landmarks
  const ariaRoles = (html.match(/role=["'][^"']+["']/gi) || []).length;
  const ariaLabels = (html.match(/aria-label[s]?=["'][^"']+["']/gi) || []).length;
  findings.push({
    label: "ARIA Usage",
    value: `${ariaRoles} roles, ${ariaLabels} labels`,
    status: ariaRoles + ariaLabels > 3 ? "good" : ariaRoles + ariaLabels > 0 ? "warning" : "info",
  });

  // Heading hierarchy
  const headingOrder: number[] = [];
  const headingRegex = /<h([1-6])[\s>]/gi;
  let match;
  while ((match = headingRegex.exec(html)) !== null) {
    headingOrder.push(parseInt(match[1]));
  }
  let hierarchyOk = true;
  for (let i = 1; i < headingOrder.length; i++) {
    if (headingOrder[i] > headingOrder[i - 1] + 1) {
      hierarchyOk = false;
      break;
    }
  }
  findings.push({
    label: "Heading Hierarchy",
    value: headingOrder.length === 0
      ? "No headings found"
      : hierarchyOk
        ? `${headingOrder.length} headings, proper order`
        : `${headingOrder.length} headings, skipped levels`,
    status: headingOrder.length === 0 ? "warning" : hierarchyOk ? "good" : "warning",
  });
  if (!hierarchyOk) score -= 10;

  // Form labels
  const inputs = (html.match(/<input[^>]*>/gi) || []).filter(
    (t) => !/type=["'](?:hidden|submit|button|reset)["']/i.test(t)
  ).length;
  const labels = (html.match(/<label[\s>]/gi) || []).length;
  if (inputs > 0) {
    findings.push({
      label: "Form Labels",
      value: `${labels} labels for ${inputs} inputs`,
      status: labels >= inputs ? "good" : labels > 0 ? "warning" : "bad",
    });
    if (labels < inputs) score -= 10;
  }

  // Skip navigation link
  const hasSkipNav = /skip.*(?:nav|content|main)/i.test(html);
  findings.push({
    label: "Skip Navigation",
    value: hasSkipNav ? "Present" : "Not found",
    status: hasSkipNav ? "good" : "info",
  });

  // Semantic elements
  const semanticElements = ["<main", "<nav", "<header", "<footer", "<article", "<section", "<aside"];
  const found = semanticElements.filter((el) => html.toLowerCase().includes(el));
  findings.push({
    label: "Semantic HTML",
    value: `${found.length}/7 elements used`,
    status: found.length >= 4 ? "good" : found.length >= 2 ? "warning" : "bad",
  });
  if (found.length < 2) score -= 10;

  return {
    category: "accessibility",
    title: "Accessibility",
    grade: gradeFromScore(Math.max(0, score)),
    score: Math.max(0, score),
    findings,
  };
}

// ─── DNS & Infra Scanner ──────────────────────────────────────────────

export function scanDNS(
  headers: Record<string, string>,
  url: string
): ScanResult {
  const findings: Finding[] = [];
  let score = 80;

  // Server header
  const server = headers["server"] || "";
  findings.push({
    label: "Server",
    value: server || "Hidden",
    status: server ? "info" : "good",
  });
  if (!server) score += 5; // Hiding server info is good

  // Hosting provider detection
  const hosting: [string, RegExp][] = [
    ["Vercel", /vercel/i],
    ["Netlify", /netlify/i],
    ["AWS", /amazon|aws|cloudfront/i],
    ["Google Cloud", /google|gws/i],
    ["Cloudflare", /cloudflare/i],
    ["Heroku", /heroku/i],
    ["DigitalOcean", /digitalocean/i],
    ["Nginx", /nginx/i],
    ["Apache", /apache/i],
  ];
  const headerStr = JSON.stringify(headers).toLowerCase() + " " + server.toLowerCase();
  let hostDetected = false;
  for (const [name, pattern] of hosting) {
    if (pattern.test(headerStr)) {
      findings.push({ label: "Hosting", value: name, status: "info" });
      hostDetected = true;
      break;
    }
  }
  if (!hostDetected) {
    findings.push({ label: "Hosting", value: "Unknown", status: "info" });
  }

  // X-Powered-By
  const powered = headers["x-powered-by"] || "";
  findings.push({
    label: "X-Powered-By",
    value: powered || "Hidden",
    status: powered ? "warning" : "good",
  });
  if (powered) score -= 5;

  // HTTP version (from headers)
  const via = headers["via"] || "";
  if (via) {
    findings.push({ label: "Via", value: via, status: "info" });
  }

  // Cache headers
  const cacheControl = headers["cache-control"] || "";
  findings.push({
    label: "Cache-Control",
    value: cacheControl || "Not set",
    status: cacheControl ? "good" : "warning",
  });
  if (!cacheControl) score -= 5;

  // HTTPS used
  const isHttps = url.startsWith("https://");
  findings.push({
    label: "SSL/TLS",
    value: isHttps ? "Active (HTTPS)" : "Not active (HTTP)",
    status: isHttps ? "good" : "bad",
  });
  if (!isHttps) score -= 20;

  return {
    category: "dns",
    title: "DNS & Infra",
    grade: gradeFromScore(Math.max(0, Math.min(100, score))),
    score: Math.max(0, Math.min(100, score)),
    findings,
  };
}
