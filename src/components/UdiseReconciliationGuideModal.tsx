import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Database,
  Volume2,
  VolumeX,
  Film,
  Image as ImageIcon,
  MousePointer2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  speakSlowGuideNarration,
  prefetchGuideNarration,
  stopMarksSpeech,
} from '../utils/marksVoiceHelper';

interface UdiseReconciliationGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: 'kn' | 'en';
  /** Optional direct trigger to launch the SATS–UDISE Reconciliation file picker immediately */
  onStartReconcileUpload?: () => void;
}

interface UdiseGuideStep {
  stepNumber: number;
  titleKn: string;
  titleEn: string;
  descKn: string;
  descEn: string;
  narrationKn: string;
  narrationEn: string;
  audioUrlKn: string;
  tipKn: string;
  tipEn: string;
  mutedDurationMs: number;
}

const UDISE_GUIDE_STEPS: UdiseGuideStep[] = [
  {
    stepNumber: 1,
    titleKn: 'ಹಂತ 1: ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್‌ನಲ್ಲಿ SATS–UDISE ಬಟನ್ ಗುರುತಿಸಿ',
    titleEn: 'Step 1: Open Student Database & Find SATS–UDISE Button',
    descKn:
      'ಮುಖಪುಟದಿಂದ "ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್" ತೆರೆಯಿರಿ. ಮೇಲ್ಭಾಗದ ಬಟನ್ ಸಾಲಿನಲ್ಲಿ ನೀಲಿ ಬಣ್ಣದ "SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)" ಬಟನ್ ಕಾಣಿಸುತ್ತದೆ.',
    descEn:
      'Open "Student Database" from Home. In the top action bar, locate the sky-blue "SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)" button.',
    narrationKn:
      'ಹಂತ ಒಂದು. ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ತೆರೆಯಿರಿ. ಮೇಲ್ಭಾಗದಲ್ಲಿರುವ ನೀಲಿ ಬಣ್ಣದ ಸ್ಯಾಟ್ಸ್ ಯುಡೈಸ್ ಹೊಂದಾಣಿಕೆ ಬಟನ್ ಗುರುತಿಸಿ.',
    narrationEn:
      'Step one. Open Student Database and locate the blue SATS UDISE Reconciliation button in the top toolbar.',
    audioUrlKn: '/audio/guides/udise_step_1_kn.mp3',
    tipKn: 'ಈಗಾಗಲೇ ಡಾಟಾಬೇಸ್‌ನಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿಗಳು ಇದ್ದು, ಅವರ SATS ನಂಬರ್, PEN ನಂಬರ್ ಅಥವಾ DOB ಮಿಸ್ ಆಗಿದ್ದಾಗ ಈ ಸೌಲಭ್ಯ ಬಳಸಿ.',
    tipEn: 'Use this when students are already in your database and missing SATS No, PEN No, or Date of Birth.',
    mutedDurationMs: 5500,
  },
  {
    stepNumber: 2,
    titleKn: 'ಹಂತ 2: ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ UDISE+ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಸಿದ್ಧಪಡಿಸಿ',
    titleEn: 'Step 2: Keep Your Downloaded UDISE+ Excel Sheet Ready',
    descKn:
      'UDISE+ ಪೋರ್ಟಲ್‌ನಿಂದ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಎಕ್ಸೆಲ್ ಶೀಟ್ (.xlsx / .xls / .csv) ನಲ್ಲಿ Student Name, Father Name, Class, SATS No, PEN No ಮತ್ತು DOB ಕಾಲಂಗಳು ಇರಲಿ.',
    descEn:
      'Keep your downloaded UDISE+ Excel sheet (.xlsx / .xls / .csv) containing Student Name, Father Name, Class, SATS No, PEN No, and DOB.',
    narrationKn:
      'ಹಂತ ಎರಡು. ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ. ಇದರಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು, ತಂದೆಯ ಹೆಸರು, ತರಗತಿ, ಸ್ಯಾಟ್ಸ್ ನಂಬರ್, ಪೆನ್ ನಂಬರ್ ಮತ್ತು ಜನ್ಮ ದಿನಾಂಕ ಇರಬೇಕು.',
    narrationEn:
      'Step two. Keep your downloaded Excel sheet ready with Student Name, Father Name, Class, SATS Number, PEN Number, and Date of Birth.',
    audioUrlKn: '/audio/guides/udise_step_2_kn.mp3',
    tipKn: 'ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು, ತಂದೆಯ ಹೆಸರು ಮತ್ತು ತರಗತಿಯ ಆಧಾರದ ಮೇಲೆ ತಾನಾಗಿಯೇ ಸರಿಯಾದ ಮಗುವನ್ನು ಗುರುತಿಸುತ್ತದೆ.',
    tipEn: 'Matches automatically using Student Name, Father Name, and Class so no duplicates are created.',
    mutedDurationMs: 6000,
  },
  {
    stepNumber: 3,
    titleKn: 'ಹಂತ 3: SATS–UDISE ಹೊಂದಾಣಿಕೆ ಒತ್ತಿ ಎಕ್ಸೆಲ್ ಆಯ್ಕೆ ಮಾಡಿ',
    titleEn: 'Step 3: Click Reconcile & Upload Excel Sheet',
    descKn:
      'ನೀಲಿ ಬಣ್ಣದ "SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)" ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ ಮತ್ತು ನಿಮ್ಮ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ UDISE+ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಆಯ್ಕೆ ಮಾಡಿ.',
    descEn:
      'Click the blue "SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)" button and choose your downloaded UDISE+ Excel sheet.',
    narrationKn:
      'ಹಂತ ಮೂರು. ಸ್ಯಾಟ್ಸ್ ಯುಡೈಸ್ ಹೊಂದಾಣಿಕೆ ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ, ನಿಮ್ಮ ಮೊಬೈಲ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಿಂದ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಆಯ್ಕೆ ಮಾಡಿ. ಆ್ಯಪ್ ತಾನಾಗಿಯೇ ಎಲ್ಲಾ ಮಕ್ಕಳ ವಿವರಗಳನ್ನು ಹೊಂದಾಣಿಕೆ ಮಾಡುತ್ತದೆ.',
    narrationEn:
      'Step three. Click the SATS UDISE Reconciliation button and select your downloaded Excel sheet. The app automatically matches every student record.',
    audioUrlKn: '/audio/guides/udise_step_3_kn.mp3',
    tipKn: 'ಹಳೆಯ ಅಂಕಗಳು ಮತ್ತು ವಿದ್ಯಾರ್ಥಿಗಳ ಫೋಟೋಗಳಿಗೆ ಯಾವುದೇ ತೊಂದರೆಯಾಗುವುದಿಲ್ಲ.',
    tipEn: 'Your existing exam marks and student photos remain completely untouched and safe.',
    mutedDurationMs: 5800,
  },
  {
    stepNumber: 4,
    titleKn: 'ಹಂತ 4: ಹೊಂದಾಣಿಕೆ ವರದಿ (Preview) ಪರಿಶೀಲಿಸಿ',
    titleEn: 'Step 4: Review Reconciliation Summary & Updates',
    descKn:
      'ಹೊಂದಾಣಿಕೆ ವಿಂಡೋದಲ್ಲಿ Updates Ready (ನವೀಕರಣಕ್ಕೆ ಸಿದ್ಧ), Already in Sync (ಈಗಾಗಲೇ ಸರಿ ಇದೆ), Conflicts (ವ್ಯತ್ಯಾಸ) ಮತ್ತು New Students ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.',
    descEn:
      'In the Reconciliation Modal, check Updates Ready, Already in Sync, Conflicts Flagged, and New Students tabs before applying.',
    narrationKn:
      'ಹಂತ ನಾಲ್ಕು. ಪರದೆಯ ಮೇಲೆ ಹೊಂದಾಣಿಕೆ ವರದಿ ತೆರೆಯುತ್ತದೆ. ಅಲ್ಲಿ ನವೀಕರಣಕ್ಕೆ ಸಿದ್ಧವಿರುವ ವಿದ್ಯಾರ್ಥಿಗಳು, ಈಗಾಗಲೇ ಸರಿಯಿರುವ ದಾಖಲೆಗಳು ಮತ್ತು ಯಾವುದಾದರೂ ವ್ಯತ್ಯಾಸಗಳಿದ್ದರೆ ಸುಲಭವಾಗಿ ಪರಿಶೀಲಿಸಬಹುದು.',
    narrationEn:
      'Step four. The Reconciliation summary opens showing Updates Ready, Already in Sync, and any Conflicts so you can verify every match clearly.',
    audioUrlKn: '/audio/guides/udise_step_4_kn.mp3',
    tipKn: 'ಬೇಕಿದ್ದರೆ ಪ್ರತ್ಯೇಕ ವಿದ್ಯಾರ್ಥಿಯ ಟಿಕ್ ಮಾರ್ಕ್ ಆನ್ ಅಥವಾ ಆಫ್ ಮಾಡಬಹುದು.',
    tipEn: 'You can individually approve or uncheck any student update before saving.',
    mutedDurationMs: 6000,
  },
  {
    stepNumber: 5,
    titleKn: 'ಹಂತ 5: Accept All & Apply ಒತ್ತಿ ದೃಢೀಕರಿಸಿ!',
    titleEn: 'Step 5: Click Accept All & Apply to Finish!',
    descKn:
      'ಎಲ್ಲವೂ ಸರಿಯಿದ್ದರೆ "Accept All & Apply" ಅಥವಾ "Confirm & Apply" ಒತ್ತಿ. ಎಲ್ಲಾ ಮಕ್ಕಳ SATS ನಂಬರ್, PEN ನಂಬರ್ ಮತ್ತು DOB ಡಾಟಾಬೇಸ್‌ನಲ್ಲಿ ತಕ್ಷಣ ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತದೆ!',
    descEn:
      'Click "Accept All & Apply" or "Confirm & Apply". All missing SATS numbers, PEN numbers, and Dates of Birth update cleanly across your database!',
    narrationKn:
      'ಹಂತ ಐದು. ಕೊನೆಯದಾಗಿ ಅಕ್ಸೆಪ್ಟ್ ಆಲ್ ಅಂಡ್ ಅಪ್ಲೈ ಬಟನ್ ಒತ್ತಿ. ತಕ್ಷಣವೇ ಎಲ್ಲಾ ಮಕ್ಕಳ ಸ್ಯಾಟ್ಸ್ ನಂಬರ್, ಪೆನ್ ನಂಬರ್ ಮತ್ತು ಜನ್ಮ ದಿನಾಂಕ ಡಾಟಾಬೇಸ್‌ನಲ್ಲಿ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಣಗೊಳ್ಳುತ್ತದೆ.',
    narrationEn:
      'Step five. Finally click Accept All and Apply. All missing SATS numbers, PEN numbers, and Dates of Birth update immediately across your school database.',
    audioUrlKn: '/audio/guides/udise_step_5_kn.mp3',
    tipKn: 'ನವೀಕರಣವಾದ ತಕ್ಷಣ TC, ಜಾತಿ/ಜನ್ಮ ದಿನಾಂಕ ಪತ್ರ ಮತ್ತು ಅಂಕಪಟ್ಟಿಗಳಲ್ಲಿ ಹೊಸ SATS, PEN ಮತ್ತು DOB ತಾನಾಗಿಯೇ ಬರುತ್ತದೆ!',
    tipEn: 'Updated SATS, PEN, and DOB automatically appear in TC, Caste & Birth Certificates, and Marks Cards!',
    mutedDurationMs: 6000,
  },
];

/** Visual animated stage synchronized 1:1 with audio progress */
const UdiseAnimatedStepScreen: React.FC<{
  stepIndex: number;
  animated?: boolean;
  progressPct?: number;
}> = ({ stepIndex, animated = true, progressPct = 100 }) => {
  const tick = !animated
    ? 2
    : progressPct < 18
    ? 0
    : progressPct < 52
    ? 1
    : progressPct < 82
    ? 2
    : 3;

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-cyan-700/70 bg-slate-950 shadow-inner select-none">
      {/* Mini App Browser Frame */}
      <div className="bg-slate-900 px-3 py-1.5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 text-[10px] font-mono font-bold text-slate-400">
            SRMS — UDISE+ / SATS ಹೊಂದಾಣಿಕೆ (Reconciliation)
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-cyan-900/80 text-[10px] font-black text-cyan-200 border border-cyan-500/50">
          ಹಂತ {stepIndex + 1} / 5
        </span>
      </div>

      {/* Stage Viewport */}
      <div className="relative h-[230px] sm:h-[260px] p-3 sm:p-4 bg-gradient-to-br from-slate-900 via-cyan-950/70 to-slate-950 overflow-hidden flex flex-col justify-between">
        {/* SCENE 1: Locate SATS–UDISE Button in Student Database */}
        {stepIndex === 0 && (
          <div className="h-full flex flex-col justify-between">
            <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-1 rounded-lg bg-blue-900 text-blue-100 text-[10px] font-black flex items-center gap-1">
                <Database className="w-3 h-3" />
                <span>ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್</span>
              </span>
              <span className="px-2 py-1 rounded-lg bg-emerald-600/80 text-slate-950 text-[10px] font-black">
                IMPORT EXCEL
              </span>
              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 ring-4 ring-cyan-300/60 scale-105 shadow-lg'
                    : 'bg-cyan-600 text-slate-950'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${tick >= 2 ? 'animate-spin' : ''}`} />
                <span>SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)</span>
              </span>
            </div>

            <div className="bg-slate-900/80 border border-cyan-500/40 rounded-xl p-3 my-auto space-y-1.5">
              <div className="text-xs font-black text-cyan-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>ಡ್ಯೂಪ್ಲಿಕೇಟ್ ಇಲ್ಲದೆ SATS, PEN & DOB ಹೊಂದಾಣಿಕೆ</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] font-bold text-slate-200 pt-1">
                <div className="bg-slate-800/90 p-2 rounded-lg border border-slate-700 text-center">
                  <div className="text-amber-300 font-black">ಹೆಸರು + ತಂದೆ</div>
                  <div className="text-[9px] text-slate-400">Auto Match</div>
                </div>
                <div className="bg-slate-800/90 p-2 rounded-lg border border-slate-700 text-center">
                  <div className="text-cyan-300 font-black">SATS + PEN</div>
                  <div className="text-[9px] text-slate-400">Auto Fill</div>
                </div>
                <div className="bg-slate-800/90 p-2 rounded-lg border border-slate-700 text-center">
                  <div className="text-emerald-300 font-black">DOB ಅಪ್‌ಡೇಟ್</div>
                  <div className="text-[9px] text-slate-400">Zero Duplicates</div>
                </div>
              </div>
            </div>

            <div
              className="pointer-events-none absolute z-20 transition-all duration-700 ease-out flex items-center gap-1"
              style={{
                left: tick === 0 ? '20%' : tick === 1 ? '58%' : '62%',
                top: tick === 0 ? '70%' : tick === 1 ? '20%' : '26%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
              {tick >= 1 && (
                <span className="px-1.5 py-0.5 rounded bg-cyan-300 text-slate-950 text-[9px] font-black shadow">
                  ಇಲ್ಲಿ ಕ್ಲಿಕ್ ಮಾಡಿ!
                </span>
              )}
            </div>
          </div>
        )}

        {/* SCENE 2: Prepare UDISE+ / SATS Excel File */}
        {stepIndex === 1 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-black">
                <FileSpreadsheet className="w-4 h-4" />
                <span>UDISE_Plus_Excel_Sheet.xlsx</span>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 text-[10px] font-black">
                .xlsx / .xls / .csv
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border-2 border-cyan-500 shadow-lg text-[9px] sm:text-[10px] text-slate-900">
              <div className="grid grid-cols-5 bg-cyan-800 text-white font-black text-center">
                <div className="p-1.5 border-r border-cyan-700">NAME</div>
                <div className="p-1.5 border-r border-cyan-700">FATHER</div>
                <div className="p-1.5 border-r border-cyan-700">SATS NO</div>
                <div className="p-1.5 border-r border-cyan-700">PEN NO</div>
                <div className="p-1.5">DOB</div>
              </div>
              {[
                ['AARAV PATIL', 'SURESH PATIL', '045128901', '21094812031', '14-06-2016'],
                ['BHAVANA GOWDA', 'RAMESH GOWDA', '045128902', '21094812042', '22-08-2016'],
                ['CHETAN K', 'MAHESH K', '045128903', '21094812059', '05-03-2017'],
              ].map((row, idx) => (
                <div
                  key={row[2]}
                  className={`grid grid-cols-5 text-center border-t border-slate-200 font-bold transition-all duration-500 ${
                    tick >= 1 ? 'opacity-100 translate-x-0' : 'opacity-40 translate-x-2'
                  } ${idx % 2 === 0 ? 'bg-cyan-50/40' : 'bg-white'}`}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                >
                  <div className="p-1.5 border-r border-slate-200 truncate">{row[0]}</div>
                  <div className="p-1.5 border-r border-slate-200 truncate">{row[1]}</div>
                  <div className="p-1.5 border-r border-slate-200 font-mono text-blue-800">{row[2]}</div>
                  <div className="p-1.5 border-r border-slate-200 font-mono text-emerald-700 truncate">{row[3]}</div>
                  <div className="p-1.5 font-mono text-slate-800">{row[4]}</div>
                </div>
              ))}
            </div>

            <div className="text-[10px] font-bold text-cyan-200 flex items-center justify-between">
              <span>✓ UDISE+ PEN ನಂಬರ್ & SATS ನಂಬರ್ ಎರಡೂ ಸೇರುತ್ತದೆ</span>
              <span className="text-amber-300">DOB ಸ್ವಯಂಚಾಲಿತ ಹೊಂದಾಣಿಕೆ</span>
            </div>
          </div>
        )}

        {/* SCENE 3: Select Excel File & Auto-Match */}
        {stepIndex === 2 && (
          <div className="h-full flex flex-col justify-between">
            <div className="flex justify-center">
              <span
                className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-slate-950 ring-4 ring-cyan-300/60 scale-105'
                    : 'bg-cyan-600 text-slate-950'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${tick >= 2 ? 'animate-spin' : ''}`} />
                <span>SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)</span>
              </span>
            </div>

            <div className="my-auto flex items-center justify-center">
              <div
                className={`w-full max-w-sm rounded-xl border-2 border-dashed p-3.5 text-center transition-all duration-500 ${
                  tick >= 2
                    ? 'border-cyan-400 bg-cyan-950/60'
                    : 'border-slate-600 bg-slate-900/60'
                }`}
              >
                <div className="mx-auto w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400 flex items-center justify-center mb-1.5">
                  <Upload className="w-5 h-5 text-cyan-300" />
                </div>
                <div className="text-xs font-black text-white">
                  {tick >= 2
                    ? '✓ UDISE_Plus_Excel_Sheet.xlsx ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿದೆ...'
                    : 'ನಿಮ್ಮ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಆಯ್ಕೆ ಮಾಡಿ'}
                </div>
                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                    style={{ width: tick === 0 ? '15%' : tick === 1 ? '55%' : '100%' }}
                  />
                </div>
              </div>
            </div>

            <div className="text-center text-[10px] font-bold text-emerald-300">
              ಹೆಸರು + ತಂದೆಯ ಹೆಸರು + ತರಗತಿ ಪರಿಶೀಲಿಸಿ ಸುರಕ್ಷಿತವಾಗಿ ಮ್ಯಾಚ್ ಮಾಡಲಾಗುತ್ತಿದೆ
            </div>
          </div>
        )}

        {/* SCENE 4: Reconciliation Modal Summary Cards */}
        {stepIndex === 3 && (
          <div className="h-full flex items-center justify-center">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border-2 border-cyan-400 overflow-hidden text-slate-900">
              <div className="bg-gradient-to-r from-blue-950 to-indigo-950 text-white px-3.5 py-2 flex items-center justify-between">
                <span className="text-xs font-black">SATS–UDISE Plus Reconciliation</span>
                <span className="px-2 py-0.5 rounded bg-cyan-400 text-slate-950 text-[10px] font-black">
                  48 ದಾಖಲೆ ಪರಿಶೀಲನೆ
                </span>
              </div>
              <div className="p-3 space-y-2">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div
                    className={`p-2 rounded-xl border border-emerald-300 bg-emerald-50 transition-all duration-500 ${
                      tick >= 1 ? 'scale-105 ring-2 ring-emerald-400' : ''
                    }`}
                  >
                    <div className="text-[9px] font-black text-emerald-800">Updates Ready</div>
                    <div className="text-base font-black text-emerald-700">26</div>
                  </div>
                  <div className="p-2 rounded-xl border border-blue-200 bg-blue-50">
                    <div className="text-[9px] font-black text-blue-800">In Sync</div>
                    <div className="text-base font-black text-blue-900">19</div>
                  </div>
                  <div className="p-2 rounded-xl border border-amber-300 bg-amber-50">
                    <div className="text-[9px] font-black text-amber-800 flex items-center justify-center gap-0.5">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      <span>Conflicts</span>
                    </div>
                    <div className="text-base font-black text-amber-700">1</div>
                  </div>
                  <div className="p-2 rounded-xl border border-indigo-200 bg-indigo-50">
                    <div className="text-[9px] font-black text-indigo-800">New</div>
                    <div className="text-base font-black text-indigo-900">2</div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2 text-[10px] font-bold flex items-center justify-between">
                  <span className="text-slate-800">AARAV PATIL (5th)</span>
                  <span className="text-emerald-700 font-mono">
                    SATS: 045128901 • DOB: 14-06-2016 ✓
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 5: Accept All & Apply -> Updated! */}
        {stepIndex === 4 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="bg-emerald-500/20 border border-emerald-400 rounded-xl px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
                <CheckCircle2 className="w-4 h-4" />
                <span>✓ SATS, PEN & DOB ಯಶಸ್ವಿಯಾಗಿ ಹೊಂದಾಣಿಕೆಯಾಗಿದೆ!</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-emerald-500 text-white ring-4 ring-emerald-300/60 scale-105'
                    : 'bg-emerald-700 text-white'
                }`}
              >
                Accept All & Apply ✓
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border border-slate-300 text-[10px] text-slate-900">
              <div className="bg-blue-950 text-white px-2.5 py-1 font-black flex items-center justify-between">
                <span>ನವೀಕರಿಸಿದ ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ (Updated DB)</span>
                <span className="text-amber-300">TC • Marks Card Ready ✓</span>
              </div>
              {[
                { name: 'AARAV PATIL', sats: '045128901', pen: '21094812031', dob: '14-06-2016' },
                { name: 'BHAVANA GOWDA', sats: '045128902', pen: '21094812042', dob: '22-08-2016' },
              ].map((st, idx) => (
                <div
                  key={st.sats}
                  className={`px-2.5 py-1.5 border-t border-slate-200 flex items-center justify-between font-bold transition-all duration-500 ${
                    tick >= 1 ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-1'
                  }`}
                  style={{ transitionDelay: `${idx * 120}ms` }}
                >
                  <span>{st.name}</span>
                  <span className="font-mono text-[9px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">
                    SATS: {st.sats} • PEN: {st.pen} • {st.dob}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ಈಗ TC, ಜಾತಿ/ಜನ್ಮ ದಿನಾಂಕ ಪತ್ರ & ಅಂಕಪಟ್ಟಿಯಲ್ಲಿ ಎಲ್ಲಾ ಸಂಖ್ಯೆಗಳು ಸರಿಯಾಗಿ ಬರುತ್ತವೆ!</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const UdiseReconciliationGuideModal: React.FC<UdiseReconciliationGuideModalProps> = ({
  isOpen,
  onClose,
  onStartReconcileUpload,
}) => {
  const [narrationLang, setNarrationLang] = useState<'kn' | 'en'>('kn');
  const [viewMode, setViewMode] = useState<'video' | 'screenshots'>('video');
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [voiceNarration, setVoiceNarration] = useState(true);
  const [isSpeakingNow, setIsSpeakingNow] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const isKn = narrationLang === 'kn';
  const advanceTimerRef = useRef<number | null>(null);
  const progressIntervalRef = useRef<number | null>(null);

  const clearStepTimers = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (progressIntervalRef.current !== null) {
      window.clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      clearStepTimers();
      stopMarksSpeech();
      setIsSpeakingNow(false);
      return;
    }
    setNarrationLang('kn');
    setCurrentStep(0);
    setIsPlaying(true);
    setProgressPct(0);
  }, [isOpen]);

  useEffect(() => {
    clearStepTimers();

    if (!isOpen || viewMode !== 'video' || !isPlaying) {
      stopMarksSpeech();
      setIsSpeakingNow(false);
      return;
    }

    const step = UDISE_GUIDE_STEPS[currentStep];
    if (!step) return;

    const advanceToNext = () => {
      setProgressPct(100);
      if (currentStep < UDISE_GUIDE_STEPS.length - 1) {
        setCurrentStep((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    if (voiceNarration) {
      let stepDone = false;
      setProgressPct(4);

      const nextStep = UDISE_GUIDE_STEPS[currentStep + 1];
      if (nextStep) {
        prefetchGuideNarration(
          narrationLang === 'kn' ? nextStep.narrationKn : nextStep.narrationEn,
          narrationLang,
          narrationLang === 'kn' ? nextStep.audioUrlKn : undefined
        );
      }

      advanceTimerRef.current = window.setTimeout(() => {
        if (!stepDone) {
          stepDone = true;
          clearStepTimers();
          setIsSpeakingNow(false);
          advanceToNext();
        }
      }, 16000);

      const narrationText = narrationLang === 'kn' ? step.narrationKn : step.narrationEn;
      const staticAudioUrl = narrationLang === 'kn' ? step.audioUrlKn : undefined;
      speakSlowGuideNarration(
        narrationText,
        narrationLang,
        {
          onStart: () => {
            setIsSpeakingNow(true);
            clearStepTimers();
          },
          onProgress: (fraction) => {
            if (!stepDone) {
              setProgressPct(Math.max(4, Math.min(99, Math.round(fraction * 100))));
            }
          },
          onEnd: () => {
            if (stepDone) return;
            stepDone = true;
            setIsSpeakingNow(false);
            clearStepTimers();
            setProgressPct(100);
            advanceTimerRef.current = window.setTimeout(() => {
              advanceToNext();
            }, 700);
          },
          onAutoplayBlocked: () => {
            setIsSpeakingNow(false);
          },
        },
        staticAudioUrl
      );
    } else {
      stopMarksSpeech();
      setIsSpeakingNow(false);
      const duration = step.mutedDurationMs || 5800;
      const startTime = Date.now();
      setProgressPct(0);

      progressIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startTime;
        const pct = Math.min(100, (elapsed / duration) * 100);
        setProgressPct(pct);
        if (elapsed >= duration) {
          clearStepTimers();
          advanceToNext();
        }
      }, 60);
    }

    return () => {
      clearStepTimers();
    };
  }, [isOpen, viewMode, isPlaying, currentStep, voiceNarration, narrationLang]);

  useEffect(() => {
    return () => {
      clearStepTimers();
      stopMarksSpeech();
    };
  }, []);

  if (!isOpen) return null;

  const activeStep = UDISE_GUIDE_STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-[150] print:hidden bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border-2 border-cyan-300 w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-950 via-cyan-950 to-blue-950 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-cyan-400 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-cyan-300 shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-wide">
                {isKn
                  ? 'UDISE+ / SATS ಹೊಂದಾಣಿಕೆ Excel ಅಪ್‌ಲೋಡ್ ಮಾರ್ಗದರ್ಶಿ'
                  : 'UDISE+ / SATS Reconciliation Excel Upload Guide'}
              </h2>
              <p className="text-[11px] text-cyan-200 font-semibold">
                {isKn
                  ? 'ಕನ್ನಡ ಧ್ವನಿ ವಿವರಣೆ + ಅನಿಮೇಟೆಡ್ ವೀಡಿಯೊ & ಸ್ಕ್ರೀನ್‌ಶಾಟ್'
                  : 'Kannada Voice Narration + Animated Video & Screenshots'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-700 text-xs font-black">
              <button
                type="button"
                onClick={() => {
                  setViewMode('video');
                  setIsPlaying(true);
                }}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'video'
                    ? 'bg-cyan-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{isKn ? 'ಅನಿಮೇಟೆಡ್ ವೀಡಿಯೊ' : 'Animated Video'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('screenshots');
                  setIsPlaying(false);
                  stopMarksSpeech();
                }}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'screenshots'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{isKn ? 'ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಹಂತಗಳು' : 'Screenshots'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                clearStepTimers();
                stopMarksSpeech();
                onClose();
              }}
              className="p-1.5 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="ಮುಚ್ಚಿ / Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50 space-y-4">
          {viewMode === 'video' ? (
            <>
              <UdiseAnimatedStepScreen
                stepIndex={currentStep}
                animated={true}
                progressPct={progressPct}
              />

              {/* Timeline Bar */}
              <div className="grid grid-cols-5 gap-1.5">
                {UDISE_GUIDE_STEPS.map((st, idx) => (
                  <button
                    key={st.stepNumber}
                    type="button"
                    onClick={() => {
                      setCurrentStep(idx);
                      setIsPlaying(true);
                    }}
                    className="group text-left cursor-pointer"
                  >
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${
                          idx < currentStep
                            ? 'bg-emerald-600 w-full'
                            : idx === currentStep
                            ? 'bg-cyan-600'
                            : 'w-0'
                        }`}
                        style={idx === currentStep ? { width: `${progressPct}%` } : undefined}
                      />
                    </div>
                    <div
                      className={`mt-1 text-[10px] font-black text-center ${
                        idx === currentStep ? 'text-cyan-900' : 'text-slate-500'
                      }`}
                    >
                      {isKn ? `ಹಂತ ${st.stepNumber}` : `Step ${st.stepNumber}`}
                    </div>
                  </button>
                ))}
              </div>

              {/* Active Step Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-slate-950">
                    {isKn ? activeStep.titleKn : activeStep.titleEn}
                  </h3>
                  {isSpeakingNow && voiceNarration && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-900 border border-cyan-200 text-[11px] font-black">
                      <Volume2 className="w-3.5 h-3.5 text-cyan-700 animate-pulse" />
                      <span>{isKn ? 'ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಲಾಗುತ್ತಿದೆ...' : 'Speaking...'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                  {isKn ? activeStep.descKn : activeStep.descEn}
                </p>
                <div className="text-[11px] font-bold text-cyan-950 bg-cyan-50 border border-cyan-200 rounded-xl px-3 py-2">
                  💡 {isKn ? activeStep.tipKn : activeStep.tipEn}
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3 rounded-2xl">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === UDISE_GUIDE_STEPS.length - 1 && !isPlaying) {
                        setCurrentStep(0);
                        setIsPlaying(true);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>
                      {isPlaying
                        ? isKn
                          ? 'ನಿಲ್ಲಿಸಿ (Pause)'
                          : 'Pause'
                        : isKn
                        ? 'ಪ್ಲೇ ಮಾಡಿ (Play)'
                        : 'Play'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep((prev) => Math.max(0, prev - 1));
                      setIsPlaying(true);
                    }}
                    disabled={currentStep === 0}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white cursor-pointer transition"
                    title="Previous Step"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep((prev) => Math.min(UDISE_GUIDE_STEPS.length - 1, prev + 1));
                      setIsPlaying(true);
                    }}
                    disabled={currentStep === UDISE_GUIDE_STEPS.length - 1}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white cursor-pointer transition"
                    title="Next Step"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(0);
                      setIsPlaying(true);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer transition"
                    title="Restart"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-[11px] font-black">
                    <button
                      type="button"
                      onClick={() => {
                        setNarrationLang('kn');
                        setIsPlaying(true);
                      }}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition ${
                        narrationLang === 'kn'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      ಕನ್ನಡ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNarrationLang('en');
                        setIsPlaying(true);
                      }}
                      className={`px-2 py-1 rounded-lg cursor-pointer transition ${
                        narrationLang === 'en'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      English
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !voiceNarration;
                      setVoiceNarration(next);
                      if (!next) {
                        stopMarksSpeech();
                        setIsSpeakingNow(false);
                      }
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer transition ${
                      voiceNarration
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {voiceNarration ? (
                      <Volume2 className="w-4 h-4 text-amber-300" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                    <span>
                      {voiceNarration
                        ? isKn
                          ? 'ಧ್ವನಿ: ಆನ್'
                          : 'Voice: ON'
                        : isKn
                        ? 'ಧ್ವನಿ: ಆಫ್'
                        : 'Voice: OFF'}
                    </span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {UDISE_GUIDE_STEPS.map((st, idx) => (
                <div
                  key={st.stepNumber}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-cyan-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                        {st.stepNumber}
                      </span>
                      <h3 className="text-sm font-black text-slate-900">
                        {isKn ? st.titleKn : st.titleEn}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakSlowGuideNarration(
                          narrationLang === 'kn' ? st.narrationKn : st.narrationEn,
                          narrationLang,
                          undefined,
                          narrationLang === 'kn' ? st.audioUrlKn : undefined
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-200 text-[11px] font-black cursor-pointer transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isKn ? 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ' : 'Listen'}</span>
                    </button>
                  </div>

                  <UdiseAnimatedStepScreen stepIndex={idx} animated={false} />

                  <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                    {isKn ? st.descKn : st.descEn}
                  </p>
                  <div className="text-[11px] font-bold text-cyan-950 bg-cyan-50 border border-cyan-200 rounded-xl px-3 py-1.5">
                    💡 {isKn ? st.tipKn : st.tipEn}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
          {onStartReconcileUpload && (
            <button
              type="button"
              onClick={() => {
                clearStepTimers();
                stopMarksSpeech();
                onClose();
                onStartReconcileUpload();
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>
                {isKn ? 'ಈಗಲೇ UDISE+ Excel ಅಪ್‌ಲೋಡ್ ಮಾಡಿ' : 'Upload UDISE+ Excel Now'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              clearStepTimers();
              stopMarksSpeech();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer transition"
          >
            {isKn ? 'ಮುಚ್ಚಿ (Close)' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
