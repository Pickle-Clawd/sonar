"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ScanResult, CATEGORY_META, ScanCategory } from "@/lib/types";
import { useState } from "react";

interface RadarProps {
  results: ScanResult[];
  overallScore: number | null;
  overallGrade: string | null;
  scanning: boolean;
  onSelectResult: (result: ScanResult | null) => void;
  selectedCategory: ScanCategory | null;
}

const RING_COUNT = 4;

export default function Radar({
  results,
  overallScore,
  overallGrade,
  scanning,
  onSelectResult,
  selectedCategory,
}: RadarProps) {
  const [hoveredBlip, setHoveredBlip] = useState<ScanCategory | null>(null);
  const size = 400;
  const center = size / 2;
  const maxRadius = size / 2 - 20;

  function getBlipPosition(category: ScanCategory) {
    const meta = CATEGORY_META[category];
    const ringRadius = (meta.ring / RING_COUNT) * maxRadius + maxRadius * 0.15;
    const angleRad = (meta.angle * Math.PI) / 180;
    return {
      x: center + ringRadius * Math.cos(angleRad),
      y: center + ringRadius * Math.sin(angleRad),
    };
  }

  function gradeColor(grade: string) {
    switch (grade) {
      case "A": return "#34d399";
      case "B": return "#22d3ee";
      case "C": return "#fbbf24";
      case "D": return "#fb923c";
      case "F": return "#f87171";
      default: return "#6b7280";
    }
  }

  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[500px] aspect-square"
      >
        {/* Background rings */}
        {Array.from({ length: RING_COUNT }, (_, i) => {
          const r = ((i + 1) / RING_COUNT) * maxRadius;
          return (
            <circle
              key={i}
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke="rgba(34,197,94,0.15)"
              strokeWidth="1"
            />
          );
        })}

        {/* Cross lines */}
        {[0, 45, 90, 135].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          return (
            <line
              key={angle}
              x1={center + maxRadius * Math.cos(rad)}
              y1={center + maxRadius * Math.sin(rad)}
              x2={center - maxRadius * Math.cos(rad)}
              y2={center - maxRadius * Math.sin(rad)}
              stroke="rgba(34,197,94,0.1)"
              strokeWidth="1"
            />
          );
        })}

        {/* Sweep line */}
        {scanning && (
          <motion.line
            x1={center}
            y1={center}
            x2={center}
            y2={center - maxRadius}
            stroke="rgba(34,197,94,0.6)"
            strokeWidth="2"
            style={{ transformOrigin: `${center}px ${center}px` }}
            animate={{ rotate: 360 }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        )}

        {/* Sweep gradient cone */}
        {scanning && (
          <>
            <defs>
              <linearGradient id="sweepFade" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(34,197,94,0)" />
                <stop offset="100%" stopColor="rgba(34,197,94,0.12)" />
              </linearGradient>
            </defs>
            <motion.path
              d={`M ${center} ${center} L ${center} ${center - maxRadius} A ${maxRadius} ${maxRadius} 0 0 1 ${center + maxRadius * Math.sin(Math.PI / 6)} ${center - maxRadius * Math.cos(Math.PI / 6)} Z`}
              fill="url(#sweepFade)"
              style={{ transformOrigin: `${center}px ${center}px` }}
              animate={{ rotate: 360 }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          </>
        )}

        {/* Blips */}
        <AnimatePresence>
          {results.map((result) => {
            const pos = getBlipPosition(result.category);
            const meta = CATEGORY_META[result.category];
            const isSelected = selectedCategory === result.category;
            const isHovered = hoveredBlip === result.category;
            return (
              <motion.g
                key={result.category}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", duration: 0.6 }}
                style={{ cursor: "pointer" }}
                onClick={() => onSelectResult(isSelected ? null : result)}
                onMouseEnter={() => setHoveredBlip(result.category)}
                onMouseLeave={() => setHoveredBlip(null)}
              >
                {/* Ping animation */}
                <motion.circle
                  cx={pos.x}
                  cy={pos.y}
                  r={12}
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="1"
                  initial={{ r: 6, opacity: 0.8 }}
                  animate={{ r: 24, opacity: 0 }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                {/* Blip dot */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isSelected || isHovered ? 10 : 7}
                  fill={meta.color}
                  opacity={0.9}
                  className="transition-all duration-200"
                />
                {/* Grade label */}
                <text
                  x={pos.x}
                  y={pos.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#000"
                  fontSize="9"
                  fontWeight="bold"
                >
                  {result.grade}
                </text>
                {/* Category label */}
                <text
                  x={pos.x}
                  y={pos.y + 22}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.7)"
                  fontSize="10"
                >
                  {meta.title}
                </text>
              </motion.g>
            );
          })}
        </AnimatePresence>

        {/* Center score */}
        {overallGrade && (
          <motion.g
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.3 }}
          >
            <circle
              cx={center}
              cy={center}
              r={35}
              fill="rgba(0,0,0,0.6)"
              stroke={gradeColor(overallGrade)}
              strokeWidth="2"
            />
            <text
              x={center}
              y={center - 6}
              textAnchor="middle"
              dominantBaseline="central"
              fill={gradeColor(overallGrade)}
              fontSize="24"
              fontWeight="bold"
            >
              {overallGrade}
            </text>
            <text
              x={center}
              y={center + 14}
              textAnchor="middle"
              fill="rgba(255,255,255,0.6)"
              fontSize="10"
            >
              {overallScore}/100
            </text>
          </motion.g>
        )}
      </svg>

      {/* Scan lines overlay effect */}
      {scanning && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-full opacity-10">
          <div
            className="w-full h-full"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(34,197,94,0.3) 2px, rgba(34,197,94,0.3) 4px)",
            }}
          />
        </div>
      )}
    </div>
  );
}
