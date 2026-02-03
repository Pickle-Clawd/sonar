"use client";

import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import ScanInput from "@/components/ScanInput";
import Radar from "@/components/Radar";
import ResultCard from "@/components/ResultCard";
import { ScanResult, ScanCategory } from "@/lib/types";

export default function Home() {
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<ScanCategory | null>(null);
  const [overallScore, setOverallScore] = useState<number | null>(null);
  const [overallGrade, setOverallGrade] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scannedUrl, setScannedUrl] = useState<string | null>(null);

  const selectedResult = results.find((r) => r.category === selectedCategory) ?? null;

  const handleScan = useCallback(async (url: string) => {
    setScanning(true);
    setResults([]);
    setSelectedCategory(null);
    setOverallScore(null);
    setOverallGrade(null);
    setError(null);
    setScannedUrl(url);

    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Scan request failed");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);
            if (data.type === "result") {
              setResults((prev) => [...prev, data.payload as ScanResult]);
            } else if (data.type === "complete") {
              setOverallScore(data.payload.overallScore);
              setOverallGrade(data.payload.overallGrade);
            } else if (data.type === "error") {
              setError(data.payload.message);
            }
          } catch {
            // Skip malformed lines
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setScanning(false);
    }
  }, []);

  return (
    <main className="min-h-screen bg-[#0a0f1a] scanline-overlay">
      {/* Background grid pattern */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,197,94,1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,1) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      <div className="relative z-10 flex flex-col items-center px-4 py-8 md:py-12 min-h-screen">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
            <span className="text-emerald-400">S</span>
            <span className="text-white">ONAR</span>
          </h1>
          <p className="text-slate-500 text-sm font-mono tracking-widest uppercase">
            Website Intelligence Scanner
          </p>
        </motion.div>

        {/* URL Input */}
        <div className="w-full max-w-lg mb-8">
          <ScanInput onScan={handleScan} scanning={scanning} />
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mb-6 px-4 py-3 bg-red-900/30 border border-red-700/50 rounded-lg text-red-400 text-sm max-w-lg w-full text-center"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scanned URL label */}
        {scannedUrl && (results.length > 0 || scanning) && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-slate-500 text-xs font-mono mb-4 truncate max-w-md"
          >
            Scanning: {scannedUrl}
          </motion.p>
        )}

        {/* Main content area */}
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-8 w-full max-w-5xl justify-center">
          {/* Radar */}
          <div className="w-full max-w-[500px] flex-shrink-0">
            <Radar
              results={results}
              overallScore={overallScore}
              overallGrade={overallGrade}
              scanning={scanning}
              onSelectResult={(r) => setSelectedCategory(r?.category ?? null)}
              selectedCategory={selectedCategory}
            />

            {/* Category pills below radar on mobile */}
            {results.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 mt-4 lg:hidden">
                {results.map((r) => (
                  <button
                    key={r.category}
                    onClick={() =>
                      setSelectedCategory(
                        selectedCategory === r.category ? null : r.category
                      )
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-mono transition-all border ${
                      selectedCategory === r.category
                        ? "bg-emerald-600/20 border-emerald-500/50 text-emerald-400"
                        : "bg-slate-800/50 border-slate-700/50 text-slate-400 hover:text-white"
                    }`}
                  >
                    {r.title} ({r.grade})
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Result Card */}
          <div className="w-full max-w-md">
            <AnimatePresence mode="wait">
              {selectedResult && (
                <ResultCard
                  key={selectedResult.category}
                  result={selectedResult}
                  onClose={() => setSelectedCategory(null)}
                />
              )}
            </AnimatePresence>

            {/* All results summary when nothing selected */}
            {!selectedResult && results.length > 0 && !scanning && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-3"
              >
                <p className="text-slate-500 text-xs font-mono text-center mb-4">
                  Click a blip or category to view details
                </p>
                {results.map((r) => (
                  <motion.button
                    key={r.category}
                    onClick={() => setSelectedCategory(r.category)}
                    whileHover={{ x: 4 }}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-slate-900/60 border border-slate-800/50 rounded-lg hover:border-slate-700/50 transition-colors text-left"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor:
                          r.grade === "A"
                            ? "#34d399"
                            : r.grade === "B"
                              ? "#22d3ee"
                              : r.grade === "C"
                                ? "#fbbf24"
                                : r.grade === "D"
                                  ? "#fb923c"
                                  : "#f87171",
                      }}
                    />
                    <span className="text-slate-300 text-sm flex-1">
                      {r.title}
                    </span>
                    <span className="text-slate-500 text-xs font-mono">
                      {r.score}/100
                    </span>
                    <span
                      className={`font-bold text-sm ${
                        r.grade === "A"
                          ? "text-emerald-400"
                          : r.grade === "B"
                            ? "text-cyan-400"
                            : r.grade === "C"
                              ? "text-amber-400"
                              : r.grade === "D"
                                ? "text-orange-400"
                                : "text-red-400"
                      }`}
                    >
                      {r.grade}
                    </span>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-12 text-center">
          <p className="text-slate-600 text-xs font-mono">
            SONAR v1.0 &middot; Website Intelligence Scanner
          </p>
        </div>
      </div>
    </main>
  );
}
