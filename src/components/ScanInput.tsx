"use client";

import { useState, FormEvent } from "react";
import { motion } from "framer-motion";

interface ScanInputProps {
  onScan: (url: string) => void;
  scanning: boolean;
}

export default function ScanInput({ onScan, scanning }: ScanInputProps) {
  const [url, setUrl] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (url.trim() && !scanning) {
      onScan(url.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto">
      <div className="relative flex items-center">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter a URL to scan..."
          disabled={scanning}
          className="w-full bg-slate-900/80 border border-slate-700/50 rounded-xl px-5 py-3.5 pr-28 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/30 transition-all disabled:opacity-50 font-mono text-sm"
        />
        <motion.button
          type="submit"
          disabled={scanning || !url.trim()}
          whileHover={{ scale: scanning ? 1 : 1.02 }}
          whileTap={{ scale: scanning ? 1 : 0.98 }}
          className="absolute right-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-semibold px-5 py-2 rounded-lg transition-colors text-sm"
        >
          {scanning ? (
            <span className="flex items-center gap-2">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
              />
              Scanning
            </span>
          ) : (
            "Scan"
          )}
        </motion.button>
      </div>
    </form>
  );
}
