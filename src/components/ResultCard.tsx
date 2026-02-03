"use client";

import { motion } from "framer-motion";
import { ScanResult, CATEGORY_META } from "@/lib/types";

interface ResultCardProps {
  result: ScanResult;
  onClose: () => void;
}

function statusIcon(status: string) {
  switch (status) {
    case "good":
      return "✓";
    case "warning":
      return "⚠";
    case "bad":
      return "✗";
    default:
      return "●";
  }
}

function statusColor(status: string) {
  switch (status) {
    case "good":
      return "text-emerald-400";
    case "warning":
      return "text-amber-400";
    case "bad":
      return "text-red-400";
    default:
      return "text-slate-400";
  }
}

function gradeColor(grade: string) {
  switch (grade) {
    case "A":
      return "text-emerald-400 border-emerald-400";
    case "B":
      return "text-cyan-400 border-cyan-400";
    case "C":
      return "text-amber-400 border-amber-400";
    case "D":
      return "text-orange-400 border-orange-400";
    case "F":
      return "text-red-400 border-red-400";
    default:
      return "text-slate-400 border-slate-400";
  }
}

export default function ResultCard({ result, onClose }: ResultCardProps) {
  const meta = CATEGORY_META[result.category];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className="w-full max-w-md mx-auto bg-slate-900/90 backdrop-blur-sm border border-slate-700/50 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div
        className="px-5 py-4 flex items-center justify-between"
        style={{ borderBottom: `2px solid ${meta.color}30` }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: meta.color }}
          />
          <h3 className="text-lg font-semibold text-white">{result.title}</h3>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`text-2xl font-bold border-2 rounded-lg w-10 h-10 flex items-center justify-center ${gradeColor(result.grade)}`}
          >
            {result.grade}
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors text-xl leading-none"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Score bar */}
      <div className="px-5 py-3">
        <div className="flex justify-between text-xs text-slate-400 mb-1">
          <span>Score</span>
          <span>{result.score}/100</span>
        </div>
        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: meta.color }}
            initial={{ width: 0 }}
            animate={{ width: `${result.score}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Findings */}
      <div className="px-5 pb-4 space-y-2 max-h-72 overflow-y-auto">
        {result.findings.map((finding, i) => (
          <div
            key={i}
            className="flex items-start gap-2 text-sm py-1.5 border-b border-slate-800/50 last:border-0"
          >
            <span className={`${statusColor(finding.status)} mt-0.5 font-mono text-xs flex-shrink-0`}>
              {statusIcon(finding.status)}
            </span>
            <span className="text-slate-400 flex-shrink-0">{finding.label}:</span>
            <span className="text-slate-200 break-all">{finding.value}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
