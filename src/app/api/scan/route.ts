import { NextRequest } from "next/server";
import {
  scanTechStack,
  scanPerformance,
  scanSecurity,
  scanSEO,
  scanAccessibility,
  scanDNS,
} from "@/lib/scanners";
import { ScanResult, Grade } from "@/lib/types";

function gradeFromScore(score: number): Grade {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url || typeof url !== "string") {
    return Response.json({ error: "URL is required" }, { status: 400 });
  }

  let targetUrl = url.trim();
  if (!/^https?:\/\//i.test(targetUrl)) {
    targetUrl = "https://" + targetUrl;
  }

  try {
    new URL(targetUrl);
  } catch {
    return Response.json({ error: "Invalid URL" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: { type: string; payload: unknown }) => {
        controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      };

      try {
        const startTime = Date.now();
        const response = await fetch(targetUrl, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; SonarScanner/1.0; +https://sonar.thepickle.dev)",
          },
          redirect: "follow",
          signal: AbortSignal.timeout(15000),
        });
        const fetchTime = Date.now() - startTime;

        const html = await response.text();
        const headers: Record<string, string> = {};
        response.headers.forEach((value, key) => {
          headers[key.toLowerCase()] = value;
        });

        const scanners: Array<() => ScanResult> = [
          () => scanTechStack(html, headers),
          () => scanPerformance(html, headers, fetchTime),
          () => scanSecurity(html, headers, targetUrl),
          () => scanSEO(html),
          () => scanAccessibility(html),
          () => scanDNS(headers, targetUrl),
        ];

        const results: ScanResult[] = [];

        for (const scanner of scanners) {
          const result = scanner();
          results.push(result);
          send({ type: "result", payload: result });
          // Small delay to create progressive feel
          await new Promise((r) => setTimeout(r, 300));
        }

        const overallScore = Math.round(
          results.reduce((sum, r) => sum + r.score, 0) / results.length
        );

        send({
          type: "complete",
          payload: {
            url: targetUrl,
            overallScore,
            overallGrade: gradeFromScore(overallScore),
          },
        });
      } catch (err) {
        send({
          type: "error",
          payload: {
            message:
              err instanceof Error
                ? err.message
                : "Failed to fetch the target URL",
          },
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "Transfer-Encoding": "chunked",
    },
  });
}
