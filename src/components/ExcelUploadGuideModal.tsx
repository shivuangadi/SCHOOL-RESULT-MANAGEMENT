import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  Database,
  Volume2,
  VolumeX,
  Film,
  Image as ImageIcon,
  MousePointer2,
  Users,
  Sparkles,
  Languages,
} from 'lucide-react';
import {
  speakSlowGuideNarration,
  prefetchGuideNarration,
  stopMarksSpeech,
} from '../utils/marksVoiceHelper';
import { downloadSampleSatsExcel } from '../utils/satsExcelParser';

interface ExcelUploadGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: 'kn' | 'en';
  /** Optional direct trigger to open the Excel file picker immediately from inside the guide */
  onStartUpload?: () => void;
}

interface GuideStep {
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

const EXCEL_GUIDE_STEPS: GuideStep[] = [
  {
    stepNumber: 1,
    titleKn: 'ಹಂತ 1: ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ತೆರೆಯಿರಿ',
    titleEn: 'Step 1: Open Student Database',
    descKn:
      'ಮುಖಪುಟದಲ್ಲಿ ಅಥವಾ ಮೇಲಿನ ಮೆನುವಿನಲ್ಲಿರುವ "ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ (Student Database)" ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    descEn:
      'Click "Student Database (ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್)" from the Home Dashboard or top navigation bar.',
    narrationKn:
      'ಹಂತ ಒಂದು. ಮೊದಲು ಅಪ್ಲಿಕೇಶನ್ ಮುಖಪುಟದಲ್ಲಿರುವ ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    narrationEn:
      'Step one. Open the Student Database section from the Home dashboard or top menu.',
    audioUrlKn: '/audio/guides/excel_step_1_kn.mp3',
    tipKn: 'ಲಾಗಿನ್ ಆದ ನಂತರ ಮೇಲ್ಭಾಗದಲ್ಲಿ ಯಾವಾಗಲೂ ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ಟ್ಯಾಬ್ ಕಾಣಿಸುತ್ತದೆ.',
    tipEn: 'The Student Database tab is always visible in the top header after login.',
    mutedDurationMs: 6200,
  },
  {
    stepNumber: 2,
    titleKn: 'ಹಂತ 2: SATS ಎಕ್ಸೆಲ್ ಫೈಲ್ ಸಿದ್ಧಪಡಿಸಿ',
    titleEn: 'Step 2: Prepare SATS Excel File',
    descKn:
      'SATS ಪೋರ್ಟಲ್‌ನಿಂದ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ Excel (.xlsx / .xls / .csv) ಫೈಲ್ ಸಿದ್ಧವಿರಲಿ, ಅಥವಾ "Sample SATS Template" ಒತ್ತಿ ಮಾದರಿ ಶೀಟ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.',
    descEn:
      'Keep your SATS portal Excel file (.xlsx / .xls / .csv) ready, or click "Sample SATS Template" to download the ready-made format.',
    narrationKn:
      'ಹಂತ ಎರಡು. ಸ್ಯಾಟ್ಸ್ ಪೋರ್ಟಲ್‌ನಿಂದ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿದ ಎಕ್ಸೆಲ್ ಫೈಲ್ ಸಿದ್ಧವಾಗಿಟ್ಟುಕೊಳ್ಳಿ. ಅಥವಾ ಸ್ಯಾಂಪಲ್ ಸ್ಯಾಟ್ಸ್ ಟೆಂಪ್ಲೇಟ್ ಬಟನ್ ಒತ್ತಿ ಮಾದರಿ ಎಕ್ಸೆಲ್ ಶೀಟ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿಕೊಳ್ಳಿ.',
    narrationEn:
      'Step two. Keep your SATS Excel sheet ready, or click Sample SATS Template to download the exact column format.',
    audioUrlKn: '/audio/guides/excel_step_2_kn.mp3',
    tipKn: 'ಪ್ರಮುಖ ಕಾಲಂಗಳು: SATS No, PEN No, Student Name, Father Name, Mother Name, DOB, Gender, Class, Caste.',
    tipEn: 'Key columns: SATS No, PEN No, Student Name, Father Name, Mother Name, DOB, Gender, Class, Caste.',
    mutedDurationMs: 6800,
  },
  {
    stepNumber: 3,
    titleKn: 'ಹಂತ 3: IMPORT EXCEL / JSON (SATS) ಒತ್ತಿ',
    titleEn: 'Step 3: Click IMPORT EXCEL / JSON (SATS)',
    descKn:
      'ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ಮೇಲ್ಭಾಗದಲ್ಲಿರುವ ಹಸಿರು ಬಣ್ಣದ "IMPORT EXCEL / JSON (SATS)" ಬಟನ್ ಕ್ಲಿಕ್ ಮಾಡಿ, ನಿಮ್ಮ ಎಕ್ಸೆಲ್ ಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿ.',
    descEn:
      'Click the green "IMPORT EXCEL / JSON (SATS)" button in the Student Database toolbar and select your Excel file.',
    narrationKn:
      'ಹಂತ ಮೂರು. ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ಮೇಲ್ಭಾಗದಲ್ಲಿರುವ ಹಸಿರು ಬಣ್ಣದ ಇಂಪೋರ್ಟ್ ಎಕ್ಸೆಲ್ ಬಟನ್ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ. ನಿಮ್ಮ ಮೊಬೈಲ್ ಅಥವಾ ಕಂಪ್ಯೂಟರ್‌ನಲ್ಲಿರುವ ಎಕ್ಸೆಲ್ ಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿ.',
    narrationEn:
      'Step three. Click the green Import Excel button and choose your SATS Excel file from your device.',
    audioUrlKn: '/audio/guides/excel_step_3_kn.mp3',
    tipKn: '.xlsx, .xls ಮತ್ತು .csv ಎಲ್ಲಾ ಎಕ್ಸೆಲ್ ಫಾರ್ಮ್ಯಾಟ್‌ಗಳನ್ನು ಇದು ತಾನಾಗಿಯೇ ಓದುತ್ತದೆ.',
    tipEn: 'Supports .xlsx, .xls, and .csv Excel formats automatically.',
    mutedDurationMs: 6500,
  },
  {
    stepNumber: 4,
    titleKn: 'ಹಂತ 4: ಪೂರ್ವವೀಕ್ಷಣೆ ಪರಿಶೀಲಿಸಿ & ದೃಢೀಕರಿಸಿ',
    titleEn: 'Step 4: Verify Preview & Confirm Import',
    descKn:
      'ಎಲ್ಲಾ ತರಗತಿಗಳ ವಿದ್ಯಾರ್ಥಿಗಳ ಸಂಖ್ಯೆ ಪೂರ್ವವೀಕ್ಷಣೆಯಲ್ಲಿ (Preview) ಕಾಣಿಸುತ್ತದೆ. ಅದನ್ನು ಪರಿಶೀಲಿಸಿ "Confirm Import (ದೃಢೀಕರಿಸಿ)" ಒತ್ತಿ.',
    descEn:
      'The Import Preview dialog shows the total students detected for each class. Verify the list and click "Confirm Import".',
    narrationKn:
      'ಹಂತ ನಾಲ್ಕು. ಪರದೆಯ ಮೇಲೆ ಪೂರ್ವವೀಕ್ಷಣೆ ವಿಂಡೋ ತೆರೆಯುತ್ತದೆ. ಅಲ್ಲಿ ಪ್ರತಿ ತರಗತಿಯ ಮಕ್ಕಳ ಸಂಖ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಕನ್ಫರ್ಮ್ ಇಂಪೋರ್ಟ್ ಬಟನ್ ಒತ್ತಿ ದೃಢೀಕರಿಸಿ.',
    narrationEn:
      'Step four. Review the student count in the preview dialog and click Confirm Import.',
    audioUrlKn: '/audio/guides/excel_step_4_kn.mp3',
    tipKn: 'ಈಗಾಗಲೇ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ವಿದ್ಯಾರ್ಥಿಗಳ ಫೋಟೋಗಳು ಮರು-ಅಪ್‌ಲೋಡ್ ಮಾಡಿದರೂ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತವೆ!',
    tipEn: 'Existing student photos are automatically preserved even when re-importing Excel!',
    mutedDurationMs: 6800,
  },
  {
    stepNumber: 5,
    titleKn: 'ಹಂತ 5: ಅಲ್ಫಾಬೆಟಿಕಲ್ ಜೋಡಣೆ & ಕನ್ನಡ ಅನುವಾದ ಸಿದ್ಧ!',
    titleEn: 'Step 5: Auto-Sorted & Ready for Marks & TC!',
    descKn:
      'ಎಲ್ಲಾ ಮಕ್ಕಳು SATS ನಂತೆ ತಾನಾಗಿಯೇ ಅಲ್ಫಾಬೆಟಿಕಲ್ ಕ್ರಮದಲ್ಲಿ ಆಯಾ ತರಗತಿಗೆ ಸೇರಿಕೊಳ್ಳುತ್ತಾರೆ. ಬೇಕಿದ್ದರೆ "ಕನ್ನಡ (Translate to Kannada)" ಒತ್ತಿ ಕನ್ನಡಕ್ಕೆ ಬದಲಿಸಬಹುದು.',
    descEn:
      'All students are automatically arranged alphabetically by class just like SATS. You can also click "Translate to Kannada" or "Bulk Edit in Excel" anytime.',
    narrationKn:
      'ಹಂತ ಐದು. ಈಗ ಎಲ್ಲಾ ಮಕ್ಕಳ ಹೆಸರುಗಳು ಅಲ್ಫಾಬೆಟಿಕಲ್ ಕ್ರಮದಲ್ಲಿ ಆಯಾ ತರಗತಿಗೆ ಯಶಸ್ವಿಯಾಗಿ ಸೇರಿಕೊಳ್ಳುತ್ತವೆ. ಬೇಕಿದ್ದರೆ ಕನ್ನಡ ಬಟನ್ ಒತ್ತಿ ಹೆಸರುಗಳನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿಕೊಳ್ಳಬಹುದು.',
    narrationEn:
      'Step five. All students are saved alphabetically into their classes and are immediately ready for Marks Entry and Certificates.',
    audioUrlKn: '/audio/guides/excel_step_5_kn.mp3',
    tipKn: 'SATS ಮತ್ತು DOB ಮಿಸ್ ಆಗಿದ್ದರೆ "SATS–UDISE ಹೊಂದಾಣಿಕೆ" ಬಟನ್ ಬಳಸಿ ನವೀಕರಿಸಬಹುದು.',
    tipEn: 'Use "SATS-UDISE Reconcile" anytime to merge missing SATS numbers or DOBs without duplicates.',
    mutedDurationMs: 6800,
  },
];

/** Visual animated stage rendering realistic live SRMS screens synchronized 1:1 with audio progress */
const AnimatedStepScreen: React.FC<{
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
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-700 bg-slate-950 shadow-inner select-none">
      {/* Mini App Browser Frame */}
      <div className="bg-slate-900 px-3 py-1.5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 text-[10px] font-mono font-bold text-slate-400">
            SRMS — ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆ
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-indigo-900/80 text-[10px] font-black text-amber-300 border border-indigo-600/50">
          ಹಂತ {stepIndex + 1} / 5
        </span>
      </div>

      {/* Stage Viewport */}
      <div className="relative h-[230px] sm:h-[260px] p-3 sm:p-4 bg-gradient-to-br from-slate-900 via-blue-950/80 to-slate-950 overflow-hidden flex flex-col justify-between">
        {/* SCENE 1: Open Student Database */}
        {stepIndex === 0 && (
          <div className="h-full flex flex-col justify-between">
            <div className="bg-blue-950/90 border border-blue-700/60 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold">
                🏠 ಮುಖಪುಟ
              </span>
              <span
                className={`relative px-2.5 py-1 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1 transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-300/60 scale-105 shadow-lg'
                    : 'bg-blue-800 text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ (Student Database)</span>
              </span>
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold">
                📝 ಅಂಕ ನಮೂದು
              </span>
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold">
                🖨️ ವರದಿ ಮುದ್ರಣ
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 my-auto pt-2">
              <div
                className={`p-3 rounded-xl border transition-all duration-500 ${
                  tick >= 2
                    ? 'bg-emerald-950/90 border-emerald-400 shadow-lg shadow-emerald-900/40 scale-[1.03]'
                    : 'bg-slate-800/70 border-slate-700'
                }`}
              >
                <Users className="w-5 h-5 text-emerald-400 mb-1" />
                <div className="text-[11px] font-black text-white">ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್</div>
                <div className="text-[9px] text-emerald-200 mt-0.5">Add / Excel Import</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700 opacity-70">
                <FileSpreadsheet className="w-5 h-5 text-sky-400 mb-1" />
                <div className="text-[11px] font-bold text-slate-200">ಅಂಕ ನಮೂದು</div>
                <div className="text-[9px] text-slate-400 mt-0.5">FA1-4 • SA1-2</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700 opacity-70">
                <CheckCircle2 className="w-5 h-5 text-amber-400 mb-1" />
                <div className="text-[11px] font-bold text-slate-200">TC & ಅಂಕಪಟ್ಟಿ</div>
                <div className="text-[9px] text-slate-400 mt-0.5">Print / PDF</div>
              </div>
            </div>

            {/* Animated Cursor */}
            <div
              className="pointer-events-none absolute z-20 transition-all duration-700 ease-out flex items-center gap-1"
              style={{
                left: tick === 0 ? '72%' : tick === 1 ? '34%' : '22%',
                top: tick === 0 ? '72%' : tick === 1 ? '22%' : '56%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
              {tick >= 1 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-black shadow">
                  ಕ್ಲಿಕ್ ಮಾಡಿ!
                </span>
              )}
            </div>
          </div>
        )}

        {/* SCENE 2: Prepare SATS Excel File */}
        {stepIndex === 1 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
                <FileSpreadsheet className="w-4 h-4" />
                <span>SATS_Students_List.xlsx</span>
              </div>
              <div
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black flex items-center gap-1 border transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-sky-500 text-slate-950 border-sky-200 ring-4 ring-sky-400/40 scale-105'
                    : 'bg-white/10 text-white border-white/20'
                }`}
              >
                <Download className="w-3 h-3" />
                <span>Sample SATS Template</span>
              </div>
            </div>

            {/* Mini Excel Spreadsheet Visual */}
            <div className="bg-white rounded-xl overflow-hidden border-2 border-emerald-500 shadow-lg text-[9px] sm:text-[10px] text-slate-900">
              <div className="grid grid-cols-5 bg-emerald-700 text-white font-black text-center">
                <div className="p-1.5 border-r border-emerald-600">SATS NO</div>
                <div className="p-1.5 border-r border-emerald-600">STUDENT NAME</div>
                <div className="p-1.5 border-r border-emerald-600">FATHER NAME</div>
                <div className="p-1.5 border-r border-emerald-600">DOB</div>
                <div className="p-1.5">CLASS</div>
              </div>
              {[
                ['045128901', 'AARAV PATIL', 'SURESH PATIL', '14-06-2016', '5'],
                ['045128902', 'BHAVANA GOWDA', 'RAMESH GOWDA', '22-08-2016', '5'],
                ['045128903', 'CHETAN KULKARNI', 'MAHESH K', '05-03-2017', '4'],
              ].map((row, rIdx) => (
                <div
                  key={row[0]}
                  className={`grid grid-cols-5 text-center border-t border-slate-200 font-bold transition-all duration-500 ${
                    tick >= 2 ? 'opacity-100 translate-x-0' : 'opacity-40 translate-x-3'
                  } ${rIdx % 2 === 0 ? 'bg-emerald-50/40' : 'bg-white'}`}
                  style={{ transitionDelay: `${rIdx * 120}ms` }}
                >
                  <div className="p-1.5 border-r border-slate-200 font-mono text-emerald-800">{row[0]}</div>
                  <div className="p-1.5 border-r border-slate-200 truncate">{row[1]}</div>
                  <div className="p-1.5 border-r border-slate-200 truncate">{row[2]}</div>
                  <div className="p-1.5 border-r border-slate-200 font-mono">{row[3]}</div>
                  <div className="p-1.5 text-blue-700 font-black">{row[4]}th</div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] font-bold text-emerald-300">
              <span>✓ .xlsx / .xls / .csv ಫಾರ್ಮ್ಯಾಟ್ ಬೆಂಬಲ</span>
              <span className="text-amber-300">PEN No • Caste • Category ಕೂಡ ಸೇರುತ್ತದೆ</span>
            </div>
          </div>
        )}

        {/* SCENE 3: Click IMPORT EXCEL / JSON (SATS) */}
        {stepIndex === 2 && (
          <div className="h-full flex flex-col justify-between">
            {/* Toolbar Mock */}
            <div className="bg-slate-900/95 border border-slate-700 rounded-xl p-2 flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-1 rounded-lg bg-amber-400/90 text-slate-950 text-[9px] font-black">
                Bulk Edit in Excel
              </span>
              <span
                className={`px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 ring-4 ring-emerald-300/60 scale-105 shadow-xl'
                    : 'bg-emerald-600 text-slate-950'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>IMPORT EXCEL / JSON (SATS)</span>
              </span>
              <span className="px-2 py-1 rounded-lg bg-white/10 text-white text-[9px] font-bold">
                Sample Template
              </span>
            </div>

            {/* File Picker Animation */}
            <div className="flex items-center justify-center my-auto relative">
              <div
                className={`w-full max-w-xs rounded-xl border-2 border-dashed p-4 text-center transition-all duration-700 ${
                  tick >= 2
                    ? 'border-emerald-400 bg-emerald-950/60 scale-100'
                    : 'border-slate-600 bg-slate-900/60 scale-95'
                }`}
              >
                <div
                  className="mx-auto w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400 flex items-center justify-center mb-2 transition-transform duration-700"
                  style={{
                    transform: tick >= 2 ? 'translateY(0) scale(1.1)' : 'translateY(-14px) scale(0.9)',
                  }}
                >
                  <Upload className="w-5 h-5 text-emerald-300" />
                </div>
                <div className="text-xs font-black text-white">
                  {tick >= 2 ? '📄 SATS_School_Data.xlsx ಆಯ್ಕೆಯಾಗಿದೆ!' : 'ನಿಮ್ಮ ಎಕ್ಸೆಲ್ ಫೈಲ್ ಆಯ್ಕೆ ಮಾಡಿ...'}
                </div>
                <div className="mt-2 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-700"
                    style={{ width: tick === 0 ? '10%' : tick === 1 ? '45%' : '100%' }}
                  />
                </div>
              </div>
            </div>

            {/* Animated Cursor */}
            <div
              className="pointer-events-none absolute z-20 transition-all duration-700"
              style={{
                left: tick === 0 ? '68%' : tick === 1 ? '44%' : '52%',
                top: tick === 0 ? '70%' : tick === 1 ? '18%' : '58%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
            </div>
          </div>
        )}

        {/* SCENE 4: Preview & Confirm Import */}
        {stepIndex === 3 && (
          <div className="h-full flex items-center justify-center">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border-2 border-emerald-400 overflow-hidden text-slate-900">
              <div className="bg-emerald-700 text-white px-3.5 py-2 flex items-center justify-between">
                <span className="text-xs font-black">Excel Import Preview (ಪೂರ್ವವೀಕ್ಷಣೆ)</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                  48 ವಿದ್ಯಾರ್ಥಿಗಳು ಪತ್ತೆ
                </span>
              </div>
              <div className="p-3 space-y-2">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  {[
                    { cls: '1ನೇ', count: 10 },
                    { cls: '2ನೇ', count: 12 },
                    { cls: '3ನೇ', count: 14 },
                    { cls: '4ನೇ', count: 12 },
                  ].map((item, i) => (
                    <div
                      key={item.cls}
                      className={`p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 transition-all duration-500 ${
                        tick >= 1 ? 'opacity-100 scale-100' : 'opacity-40 scale-95'
                      }`}
                      style={{ transitionDelay: `${i * 90}ms` }}
                    >
                      <div className="text-[10px] font-bold text-slate-600">{item.cls}</div>
                      <div className="text-sm font-black text-emerald-800">{item.count}</div>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] font-bold text-slate-600 bg-slate-100 rounded-lg px-2.5 py-1.5">
                  ✓ ಈಗಿರುವ ಮಕ್ಕಳ ಫೋಟೋಗಳು ಅಳಿಸಿಹೋಗುವುದಿಲ್ಲ (Photos Safe)
                </div>
                <div className="flex justify-end pt-1">
                  <span
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all duration-500 ${
                      tick >= 2
                        ? 'bg-emerald-600 text-white ring-4 ring-emerald-300 scale-105 shadow-md'
                        : 'bg-emerald-700 text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirm Import (ದೃಢೀಕರಿಸಿ)</span>
                  </span>
                </div>
              </div>
            </div>

            <div
              className="pointer-events-none absolute z-20 transition-all duration-700"
              style={{
                left: tick < 2 ? '30%' : '66%',
                top: tick < 2 ? '35%' : '76%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
            </div>
          </div>
        )}

        {/* SCENE 5: Auto-Sorted Alphabetically & Ready */}
        {stepIndex === 4 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2 bg-emerald-500/20 border border-emerald-400 rounded-xl px-3 py-1.5">
              <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
                <CheckCircle2 className="w-4 h-4" />
                <span>✓ 48 ವಿದ್ಯಾರ್ಥಿಗಳು ಯಶಸ್ವಿಯಾಗಿ ಸೇವ್ ಆಗಿದ್ದಾರೆ!</span>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                <Languages className="w-3 h-3" />
                <span>ಕನ್ನಡ ಅನುವಾದ</span>
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border border-slate-300 text-[10px] text-slate-900">
              <div className="bg-blue-900 text-white px-2.5 py-1 font-black flex items-center justify-between">
                <span>A → Z ಅಲ್ಫಾಬೆಟಿಕಲ್ ಕ್ರಮ (SATS Order)</span>
                <span className="text-amber-300">Cloud Synced ✓</span>
              </div>
              {[
                { idx: 1, name: 'AARAV PATIL (ಆರವ್ ಪಾಟೀಲ್)', sats: '045128901' },
                { idx: 2, name: 'BHAVANA GOWDA (ಭಾವನಾ ಗೌಡ)', sats: '045128902' },
                { idx: 3, name: 'CHETAN KULKARNI (ಚೇತನ್ ಕುಲಕರ್ಣಿ)', sats: '045128903' },
              ].map((st, i) => (
                <div
                  key={st.sats}
                  className={`px-2.5 py-1.5 border-t border-slate-200 flex items-center justify-between font-bold transition-all duration-500 ${
                    tick >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                  }`}
                  style={{ transitionDelay: `${i * 140}ms` }}
                >
                  <span>
                    <span className="inline-block w-4 font-mono text-blue-700">{st.idx}.</span>{' '}
                    {st.name}
                  </span>
                  <span className="font-mono text-[9px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    SATS: {st.sats}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ಈಗ ಅಂಕ ನಮೂದು, TC, ಅಂಕಪಟ್ಟಿ ಎಲ್ಲವೂ ತಕ್ಷಣ ಬಳಸಬಹುದು!</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const ExcelUploadGuideModal: React.FC<ExcelUploadGuideModalProps> = ({
  isOpen,
  onClose,
  lang = 'kn',
  onStartUpload,
}) => {
  // Always default to pure slow Kannada narration as requested by the user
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

  // Reset when modal opens/closes (always starts with slow Kannada voice!)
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

  // Synchronized step playback:
  // When Voice Narration is ON, waits for the FULL slow Kannada voice to finish + 950ms pause before advancing!
  // When Voice Narration is OFF, uses a calm fixed timer.
  useEffect(() => {
    clearStepTimers();

    if (!isOpen || viewMode !== 'video' || !isPlaying) {
      stopMarksSpeech();
      setIsSpeakingNow(false);
      return;
    }

    const step = EXCEL_GUIDE_STEPS[currentStep];
    if (!step) return;

    const advanceToNext = () => {
      setProgressPct(100);
      if (currentStep < EXCEL_GUIDE_STEPS.length - 1) {
        setCurrentStep((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    if (voiceNarration) {
      let stepDone = false;
      setProgressPct(4);

      // Prefetch the next slide's Kannada/English audio in the background for instant zero-gap transitions
      const nextStep = EXCEL_GUIDE_STEPS[currentStep + 1];
      if (nextStep) {
        prefetchGuideNarration(
          narrationLang === 'kn' ? nextStep.narrationKn : nextStep.narrationEn,
          narrationLang,
          narrationLang === 'kn' ? nextStep.audioUrlKn : undefined
        );
      }

      // Pre-start safety fallback only if audio fails to begin at all (cancelled immediately on onStart)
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
            // Once narration starts, NEVER cut off mid-sentence; wait cleanly for onEnd!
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
      const duration = step.mutedDurationMs || 6500;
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

  const activeStep = EXCEL_GUIDE_STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-[150] print:hidden bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border-2 border-indigo-200 w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-indigo-950 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-400 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-wide">
                {isKn
                  ? 'ಎಕ್ಸೆಲ್‌ನಿಂದ ಮಕ್ಕಳ ಮಾಹಿತಿ ಅಪ್‌ಲೋಡ್ ಮಾರ್ಗದರ್ಶಿ'
                  : 'Excel to Database Student Upload Guide'}
              </h2>
              <p className="text-[11px] text-sky-200 font-semibold">
                {isKn
                  ? 'ನಿಧಾನ ಕನ್ನಡ ಧ್ವನಿ ವಿವರಣೆ + ಅನಿಮೇಟೆಡ್ ವೀಡಿಯೊ & ಸ್ಕ್ರೀನ್‌ಶಾಟ್'
                  : 'Slow Voice Narration + Animated Video & Visual Screenshots'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher: Animated Video vs Visual Screenshots */}
            <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-700 text-xs font-black">
              <button
                type="button"
                onClick={() => {
                  setViewMode('video');
                  setIsPlaying(true);
                }}
                className={`px-2.5 py-1 rounded-lg flex items-center gap-1 transition cursor-pointer ${
                  viewMode === 'video'
                    ? 'bg-emerald-500 text-slate-950 shadow'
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
              {/* Animated Video Player Stage */}
              <AnimatedStepScreen
                stepIndex={currentStep}
                animated={true}
                progressPct={progressPct}
              />

              {/* Timeline Bar across all 5 steps */}
              <div className="grid grid-cols-5 gap-1.5">
                {EXCEL_GUIDE_STEPS.map((st, idx) => (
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
                            ? 'bg-blue-600'
                            : 'w-0'
                        }`}
                        style={idx === currentStep ? { width: `${progressPct}%` } : undefined}
                      />
                    </div>
                    <div
                      className={`mt-1 text-[10px] font-black text-center ${
                        idx === currentStep ? 'text-blue-800' : 'text-slate-500'
                      }`}
                    >
                      {isKn ? `ಹಂತ ${st.stepNumber}` : `Step ${st.stepNumber}`}
                    </div>
                  </button>
                ))}
              </div>

              {/* Active Step Explanation Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-black text-blue-950">
                    {isKn ? activeStep.titleKn : activeStep.titleEn}
                  </h3>
                  {isSpeakingNow && voiceNarration && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-black">
                      <Volume2 className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
                      <span>
                        {isKn ? 'ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಲಾಗುತ್ತಿದೆ...' : 'Speaking slowly...'}
                      </span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                  {isKn ? activeStep.descKn : activeStep.descEn}
                </p>
                <div className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  💡 {isKn ? activeStep.tipKn : activeStep.tipEn}
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3 rounded-2xl">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === EXCEL_GUIDE_STEPS.length - 1 && !isPlaying) {
                        setCurrentStep(0);
                        setIsPlaying(true);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition"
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
                      setCurrentStep((prev) => Math.min(EXCEL_GUIDE_STEPS.length - 1, prev + 1));
                      setIsPlaying(true);
                    }}
                    disabled={currentStep === EXCEL_GUIDE_STEPS.length - 1}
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
                  {/* Narration Language Toggle (Defaults to Kannada) */}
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

                  {/* Voice On/Off */}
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
            /* STEP-BY-STEP VISUAL SCREENSHOTS VIEW */
            <div className="space-y-4">
              {EXCEL_GUIDE_STEPS.map((st, idx) => (
                <div
                  key={st.stepNumber}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-blue-700 text-white font-black text-xs flex items-center justify-center shrink-0">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-[11px] font-black cursor-pointer transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isKn ? 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ' : 'Listen'}</span>
                    </button>
                  </div>

                  <AnimatedStepScreen stepIndex={idx} animated={false} />

                  <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                    {isKn ? st.descKn : st.descEn}
                  </p>
                  <div className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5">
                    💡 {isKn ? st.tipKn : st.tipEn}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={downloadSampleSatsExcel}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-black flex items-center gap-1.5 cursor-pointer transition"
          >
            <Download className="w-4 h-4 text-blue-700" />
            <span>
              {isKn ? 'Sample SATS Excel ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ' : 'Download Sample SATS Excel'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {onStartUpload && (
              <button
                type="button"
                onClick={() => {
                  clearStepTimers();
                  stopMarksSpeech();
                  onClose();
                  onStartUpload();
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer transition"
              >
                <Upload className="w-4 h-4" />
                <span>{isKn ? 'ಈಗಲೇ Excel ಅಪ್‌ಲೋಡ್ ಮಾಡಿ' : 'Upload Excel Now'}</span>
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
    </div>
  );
};
