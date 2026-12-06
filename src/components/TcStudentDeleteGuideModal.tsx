import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Database,
  Search,
  ShieldCheck,
  Archive,
  Volume2,
  VolumeX,
  Film,
  Image as ImageIcon,
  MousePointer2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  speakSlowGuideNarration,
  prefetchGuideNarration,
  stopMarksSpeech,
} from '../utils/marksVoiceHelper';
import { useBackButtonHandler } from '../utils/mobileBackNav';

interface TcStudentDeleteGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: 'kn' | 'en';
  studentName?: string;
}

interface TcDeleteGuideStep {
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

const TC_DELETE_GUIDE_STEPS: TcDeleteGuideStep[] = [
  {
    stepNumber: 1,
    titleKn: 'ಹಂತ 1: ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ತೆರೆಯಿರಿ',
    titleEn: 'Step 1: Open Student Database after Issuing TC',
    descKn:
      'ಮಗುವಿಗೆ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (TC) ನೀಡಿದ ನಂತರ, ಮುಖಪುಟ ಅಥವಾ ಮೇಲಿನ ಮೆನುವಿನಿಂದ "ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ (Student Database)" ತೆರೆಯಿರಿ.',
    descEn:
      'After issuing the Transfer Certificate (TC), open "Student Database" from the Home Dashboard or top navigation menu.',
    narrationKn:
      'ಹಂತ ಒಂದು. ವಿದ್ಯಾರ್ಥಿಗೆ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ ನೀಡಿದ ನಂತರ, ಮುಖಪುಟದಿಂದ ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ ವಿಭಾಗವನ್ನು ತೆರೆಯಿರಿ.',
    narrationEn:
      'Step one. After issuing a Transfer Certificate, open the Student Database section from the Home dashboard.',
    audioUrlKn: '/audio/guides/tc_delete_step_1_kn.mp3',
    tipKn: 'TC ನೀಡಿದ ತಕ್ಷಣ ಡಾಟಾಬೇಸ್‌ನಿಂದ ಹೆಸರು ತೆಗೆಯುವುದರಿಂದ ಶಾಲೆಯ ಹಾಲಿ ದಾಖಲಾತಿ ಸಂಖ್ಯೆ ನಿಖರವಾಗಿರುತ್ತದೆ.',
    tipEn: 'Removing TC-issued students promptly keeps your active school enrollment count accurate.',
    mutedDurationMs: 6000,
  },
  {
    stepNumber: 2,
    titleKn: 'ಹಂತ 2: TC ನೀಡಿದ ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಹುಡುಕಿ',
    titleEn: 'Step 2: Find the TC-Issued Student',
    descKn:
      'ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್‌ನಲ್ಲಿರುವ ತರಗತಿ ಫಿಲ್ಟರ್ (Class Filter) ಅಥವಾ ಸರ್ಚ್ ಬಾಕ್ಸ್ (Search) ಬಳಸಿ, TC ನೀಡಿದ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ಹುಡುಕಿ.',
    descEn:
      'Use the Class Filter or Search Box in Student Database to quickly locate the student whose TC was issued.',
    narrationKn:
      'ಹಂತ ಎರಡು. ತರಗತಿ ಫಿಲ್ಟರ್ ಅಥವಾ ಸರ್ಚ್ ಬಾಕ್ಸ್ ಬಳಸಿ, ಟಿಸಿ ನೀಡಿದ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ಪಟ್ಟಿಯಲ್ಲಿ ಸುಲಭವಾಗಿ ಹುಡುಕಿ.',
    narrationEn:
      'Step two. Use the class filter or search bar to easily locate the student whose TC was issued.',
    audioUrlKn: '/audio/guides/tc_delete_step_2_kn.mp3',
    tipKn: 'ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು, ತಂದೆಯ ಹೆಸರು ಅಥವಾ SATS ನಂಬರ್ ಟೈಪ್ ಮಾಡಿ ಕ್ಷಣಾರ್ಧದಲ್ಲಿ ಹುಡುಕಬಹುದು.',
    tipEn: 'You can search instantly by Student Name, Father Name, or SATS Number.',
    mutedDurationMs: 6000,
  },
  {
    stepNumber: 3,
    titleKn: 'ಹಂತ 3: ಕೆಂಪು ಡಿಲೀಟ್ (Delete) ಐಕಾನ್ ಒತ್ತಿ',
    titleEn: 'Step 3: Click the Red Delete Icon',
    descKn:
      'ಆ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರಿನ ಮುಂದೆ ಬಲಭಾಗದಲ್ಲಿ ಕಾಣಿಸುವ ಕೆಂಪು ಬಣ್ಣದ ಕಸದ ಬುಟ್ಟಿ (Delete 🗑️) ಐಕಾನ್ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    descEn:
      'Click the red Delete (trash bin) icon displayed on the right side of that student row.',
    narrationKn:
      'ಹಂತ ಮೂರು. ಆ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರಿನ ಮುಂದೆ ಇರುವ ಕೆಂಪು ಬಣ್ಣದ ಡಿಲೀಟ್ ಐಕಾನ್ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ.',
    narrationEn:
      'Step three. Click the red Delete icon located next to that student record.',
    audioUrlKn: '/audio/guides/tc_delete_step_3_kn.mp3',
    tipKn: 'ಡಿಲೀಟ್ ಮಾಡುವ ಮುನ್ನ ಸರಿಯಾದ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು ಮತ್ತು SATS ನಂಬರ್ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
    tipEn: 'Double-check the student name and SATS number before clicking delete.',
    mutedDurationMs: 5600,
  },
  {
    stepNumber: 4,
    titleKn: 'ಹಂತ 4: ದೃಢೀಕರಣ ವಿಂಡೋದಲ್ಲಿ Delete ಒತ್ತಿ',
    titleEn: 'Step 4: Confirm Delete in Popup Dialog',
    descKn:
      'ಪರದೆಯ ಮೇಲೆ ತೆರೆಯುವ ದೃಢೀಕರಣ ವಿಂಡೋದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ, "Delete Student (ಡಿಲೀಟ್ ಮಾಡಿ)" ಬಟನ್ ಒತ್ತಿ ದೃಢೀಕರಿಸಿ.',
    descEn:
      'Review the student name inside the confirmation dialog and click "Delete Student" to confirm.',
    narrationKn:
      'ಹಂತ ನಾಲ್ಕು. ಪರದೆಯ ಮೇಲೆ ಬರುವ ದೃಢೀಕರಣ ವಿಂಡೋದಲ್ಲಿ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ಪರಿಶೀಲಿಸಿ, ಡಿಲೀಟ್ ಬಟನ್ ಒತ್ತಿ ದೃಢೀಕರಿಸಿ.',
    narrationEn:
      'Step four. Verify the student name in the confirmation popup and click Delete to confirm.',
    audioUrlKn: '/audio/guides/tc_delete_step_4_kn.mp3',
    tipKn: 'ಇದರಿಂದ ಬೇರೆ ಯಾವುದೇ ವಿದ್ಯಾರ್ಥಿಗಳ ಅಂಕಗಳು ಅಥವಾ ದಾಖಲೆಗಳಿಗೆ ತೊಂದರೆಯಾಗುವುದಿಲ್ಲ.',
    tipEn: 'Other students’ marks, photos, and certificates remain completely unaffected.',
    mutedDurationMs: 6000,
  },
  {
    stepNumber: 5,
    titleKn: 'ಹಂತ 5: ಡ್ರಾಪ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತ & ಪಟ್ಟಿ ಅಪ್‌ಡೇಟ್!',
    titleEn: 'Step 5: Safely Archived in Dropbox & Lists Updated!',
    descKn:
      'ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು ಸಕ್ರಿಯ ಡಾಟಾಬೇಸ್‌ನಿಂದ ತೆಗೆಯಲ್ಪಟ್ಟು "Student Dropbox" ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ. ತರಗತಿ ದಾಖಲಾತಿ ಮತ್ತು CCE ಫಲಿತಾಂಶ ಪಟ್ಟಿ ತಾನಾಗಿಯೇ ಸರಿಹೊಂದುತ್ತದೆ!',
    descEn:
      'The student moves safely into Student Dropbox (can be restored anytime if needed), and active class counts & CCE registers update automatically!',
    narrationKn:
      'ಹಂತ ಐದು. ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು ಡಾಟಾಬೇಸ್‌ನಿಂದ ತೆಗೆಯಲ್ಪಟ್ಟು ಡ್ರಾಪ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ. ಇದರಿಂದ ತರಗತಿ ದಾಖಲಾತಿ ಮತ್ತು ಸಿ ಸಿ ಇ ಫಲಿತಾಂಶ ಪಟ್ಟಿ ಸರಿಯಾಗಿರುತ್ತದೆ.',
    narrationEn:
      'Step five. The student is safely archived in Student Dropbox, keeping your active enrollment count and CCE result sheets completely accurate.',
    audioUrlKn: '/audio/guides/tc_delete_step_5_kn.mp3',
    tipKn: 'ಮುಂದೆ ಯಾವಾಗ ಬೇಕಾದರೂ "Student Dropbox" ತೆರೆದು ಹಳೆಯ ವಿದ್ಯಾರ್ಥಿಯ ವಿವರ ನೋಡಬಹುದು ಅಥವಾ ಮರುಪಡೆಯಬಹುದು (Restore)!',
    tipEn: 'Open "Student Dropbox" anytime to view or restore a deleted student record.',
    mutedDurationMs: 6500,
  },
];

/** Visual animated SRMS stage synchronized 1:1 with audio progress */
const TcDeleteAnimatedStepScreen: React.FC<{
  stepIndex: number;
  animated?: boolean;
  progressPct?: number;
  sampleStudentName?: string;
}> = ({ stepIndex, animated = true, progressPct = 100, sampleStudentName }) => {
  const displayName = (sampleStudentName || 'AARAV PATIL').toUpperCase();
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
    <div className="relative w-full rounded-2xl overflow-hidden border-2 border-rose-700/70 bg-slate-950 shadow-inner select-none">
      {/* Mini App Browser Frame */}
      <div className="bg-slate-900 px-3 py-1.5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="ml-2 text-[10px] font-mono font-bold text-slate-400">
            SRMS — TC ನೀಡಿದ ವಿದ್ಯಾರ್ಥಿ ಡಿಲೀಟ್ ಮಾರ್ಗದರ್ಶಿ
          </span>
        </div>
        <span className="px-2 py-0.5 rounded bg-rose-900/80 text-[10px] font-black text-rose-200 border border-rose-500/50">
          ಹಂತ {stepIndex + 1} / 5
        </span>
      </div>

      {/* Stage Viewport */}
      <div className="relative h-[230px] sm:h-[260px] p-3 sm:p-4 bg-gradient-to-br from-slate-900 via-rose-950/50 to-slate-950 overflow-hidden flex flex-col justify-between">
        {/* SCENE 1: Open Student Database after TC */}
        {stepIndex === 0 && (
          <div className="h-full flex flex-col justify-between">
            <div className="bg-emerald-500/15 border border-emerald-400/50 rounded-xl px-3 py-1.5 flex items-center justify-between text-[10px] font-black text-emerald-300">
              <span>✓ TC ನೀಡಲಾಗಿದೆ (Transfer Certificate Issued)</span>
              <span className="text-amber-300">{displayName}</span>
            </div>

            <div className="bg-blue-950/90 border border-blue-700/60 rounded-xl p-2 flex flex-wrap items-center gap-1.5 my-auto">
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold">
                🏠 ಮುಖಪುಟ
              </span>
              <span
                className={`px-2.5 py-1.5 rounded-lg text-[10px] sm:text-xs font-black flex items-center gap-1.5 transition-all duration-500 ${
                  tick >= 1
                    ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-300/60 scale-105 shadow-lg'
                    : 'bg-blue-800 text-white'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್ (Student Database)</span>
              </span>
              <span className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] font-bold">
                🖨️ ವರದಿ ಮುದ್ರಣ
              </span>
            </div>

            <div className="text-center text-[10px] font-bold text-sky-200">
              TC ನೀಡಿದ ನಂತರ ಸಕ್ರಿಯ ವಿದ್ಯಾರ್ಥಿ ಪಟ್ಟಿಯಿಂದ ಹೆಸರು ತೆಗೆಯಲು ಡಾಟಾಬೇಸ್ ತೆರೆಯಿರಿ
            </div>

            <div
              className="pointer-events-none absolute z-20 transition-all duration-700 ease-out flex items-center gap-1"
              style={{
                left: tick === 0 ? '72%' : '36%',
                top: tick === 0 ? '75%' : '48%',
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

        {/* SCENE 2: Search / Filter TC-Issued Student */}
        {stepIndex === 1 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white text-slate-900 border-2 transition-all duration-500 ${
                  tick >= 1 ? 'border-amber-400 ring-4 ring-amber-400/40' : 'border-slate-300'
                }`}
              >
                <Search className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span className="text-[11px] font-black truncate">
                  {tick >= 1 ? displayName : 'ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು ಹುಡುಕಿ...'}
                </span>
              </div>
              <span className="px-2.5 py-1.5 rounded-xl bg-blue-800 text-white text-[10px] font-black border border-blue-600">
                ತರಗತಿ: 5ನೇ
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border border-slate-300 text-[10px] text-slate-900">
              <div className="bg-slate-900 text-white px-3 py-1 font-black flex items-center justify-between">
                <span>ವಿದ್ಯಾರ್ಥಿಗಳ ಪಟ್ಟಿ (Student List)</span>
                <span className="text-amber-300">1 ಮಗು ಪತ್ತೆಯಾಗಿದೆ</span>
              </div>
              <div
                className={`px-3 py-2 flex items-center justify-between font-bold transition-all duration-500 ${
                  tick >= 2 ? 'bg-amber-100 ring-2 ring-inset ring-amber-400' : 'bg-white'
                }`}
              >
                <div>
                  <div className="text-xs font-black text-slate-950">{displayName}</div>
                  <div className="text-[9px] text-slate-600 font-mono">
                    Class 5th • SATS: 045128901 • TC Issued
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-300 font-black text-[9px]">
                  TC ನೀಡಲಾಗಿದೆ ✓
                </span>
              </div>
            </div>

            <div className="text-center text-[10px] font-bold text-amber-300">
              ✓ ಹೆಸರು ಅಥವಾ SATS ನಂಬರ್ ಹಾಕಿ ಸರಿಯಾದ ಮಗುವನ್ನು ಹುಡುಕಿ
            </div>
          </div>
        )}

        {/* SCENE 3: Click Red Delete Icon */}
        {stepIndex === 2 && (
          <div className="h-full flex flex-col justify-between">
            <div className="bg-white rounded-xl overflow-hidden border-2 border-slate-300 shadow-lg text-slate-900 my-auto">
              <div className="bg-blue-950 text-white px-3 py-1.5 text-[10px] font-black flex items-center justify-between">
                <span>ವಿದ್ಯಾರ್ಥಿ ಹೆಸರು / SATS</span>
                <span>ಕ್ರಿಯೆಗಳು (Actions)</span>
              </div>
              <div className="px-3 py-2.5 flex items-center justify-between gap-2 bg-rose-50/40">
                <div>
                  <div className="text-xs font-black text-slate-950">{displayName}</div>
                  <div className="text-[10px] text-slate-600 font-mono">5th Std • SATS: 045128901</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-[9px] font-bold">
                    Edit
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-purple-100 text-purple-800 text-[9px] font-bold">
                    TC
                  </span>
                  <span
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black flex items-center gap-1 transition-all duration-500 ${
                      tick >= 1
                        ? 'bg-rose-600 text-white ring-4 ring-rose-300 scale-110 shadow-lg'
                        : 'bg-rose-100 text-rose-700 border border-rose-300'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </span>
                </div>
              </div>
            </div>

            <div
              className="pointer-events-none absolute z-20 transition-all duration-700 ease-out flex items-center gap-1"
              style={{
                left: tick === 0 ? '32%' : '76%',
                top: tick === 0 ? '70%' : '52%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
              {tick >= 1 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black shadow">
                  ಡಿಲೀಟ್ ಒತ್ತಿ!
                </span>
              )}
            </div>
          </div>
        )}

        {/* SCENE 4: Confirm Delete Dialog */}
        {stepIndex === 3 && (
          <div className="h-full flex items-center justify-center">
            <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border-2 border-rose-400 overflow-hidden text-slate-900">
              <div className="bg-rose-700 text-white px-3.5 py-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-xs font-black">ವಿದ್ಯಾರ್ಥಿ ಡಿಲೀಟ್ ದೃಢೀಕರಣ (Confirm Delete)</span>
              </div>
              <div className="p-3.5 space-y-2.5">
                <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
                  <strong className="text-slate-950">{displayName}</strong> ವಿದ್ಯಾರ್ಥಿಯನ್ನು ಸಕ್ರಿಯ ಡಾಟಾಬೇಸ್‌ನಿಂದ ತೆಗೆದು ಡ್ರಾಪ್‌ಬಾಕ್ಸ್‌ಗೆ ಸೇರಿಸಬೇಕೇ?
                </p>
                <div className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  ✓ ಈ ದಾಖಲೆ Student Dropbox ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿಯುತ್ತದೆ.
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[10px] font-black">
                    ರದ್ದು (Cancel)
                  </span>
                  <span
                    className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black flex items-center gap-1 transition-all duration-500 ${
                      tick >= 1
                        ? 'bg-rose-600 text-white ring-4 ring-rose-300 scale-105 shadow-md'
                        : 'bg-rose-700 text-white'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Student (ಡಿಲೀಟ್ ಮಾಡಿ)</span>
                  </span>
                </div>
              </div>
            </div>

            <div
              className="pointer-events-none absolute z-20 transition-all duration-700"
              style={{
                left: tick < 1 ? '32%' : '68%',
                top: tick < 1 ? '36%' : '76%',
              }}
            >
              <MousePointer2 className="w-6 h-6 text-amber-300 fill-amber-400 drop-shadow-lg" />
            </div>
          </div>
        )}

        {/* SCENE 5: Safely Moved to Dropbox & Enrollment Updated */}
        {stepIndex === 4 && (
          <div className="h-full flex flex-col justify-between gap-2">
            <div className="bg-emerald-500/20 border border-emerald-400 rounded-xl px-3 py-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-black">
                <CheckCircle2 className="w-4 h-4" />
                <span>✓ ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್‌ನಿಂದ ಯಶಸ್ವಿಯಾಗಿ ತೆಗೆಯಲಾಗಿದೆ!</span>
              </div>
              <span className="px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black flex items-center gap-1">
                <Archive className="w-3 h-3" />
                <span>Dropbox Safe</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 my-auto">
              <div
                className={`bg-white rounded-xl p-2.5 border-2 border-emerald-400 text-slate-900 transition-all duration-500 ${
                  tick >= 1 ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-2'
                }`}
              >
                <div className="text-[10px] font-black text-emerald-800 flex items-center gap-1 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>ಸಕ್ರಿಯ ಡಾಟಾಬೇಸ್ & CCE</span>
                </div>
                <div className="text-[10px] font-bold text-slate-700">
                  ತರಗತಿ ದಾಖಲಾತಿ ಸಂಖ್ಯೆ ಮತ್ತು CCE ಫಲಿತಾಂಶ ಪಟ್ಟಿ ತಾನಾಗಿಯೇ ನಿಖರವಾಗಿ ಅಪ್‌ಡೇಟ್ ಆಗಿದೆ!
                </div>
              </div>

              <div
                className={`bg-white rounded-xl p-2.5 border-2 border-indigo-400 text-slate-900 transition-all duration-500 ${
                  tick >= 1 ? 'opacity-100 translate-y-0' : 'opacity-40 translate-y-2'
                }`}
                style={{ transitionDelay: '140ms' }}
              >
                <div className="text-[10px] font-black text-indigo-800 flex items-center gap-1 mb-1">
                  <Archive className="w-3.5 h-3.5" />
                  <span>Student Dropbox</span>
                </div>
                <div className="text-[10px] font-bold text-slate-700">
                  <strong>{displayName}</strong> ದಾಖಲೆ ಡ್ರಾಪ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತ! ಬೇಕಾದಾಗ Restore ಮಾಡಬಹುದು.
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-[10px] font-black text-amber-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ಪ್ರತಿ ಬಾರಿ TC ನೀಡಿದಾಗ ಇದೇ ಕ್ರಮ ಅನುಸರಿಸಿ!</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const TcStudentDeleteGuideModal: React.FC<TcStudentDeleteGuideModalProps> = ({
  isOpen,
  onClose,
  studentName,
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

  useBackButtonHandler(
    isOpen,
    () => {
      clearStepTimers();
      stopMarksSpeech();
      onClose();
    },
    125
  );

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

    const step = TC_DELETE_GUIDE_STEPS[currentStep];
    if (!step) return;

    const advanceToNext = () => {
      setProgressPct(100);
      if (currentStep < TC_DELETE_GUIDE_STEPS.length - 1) {
        setCurrentStep((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    if (voiceNarration) {
      let stepDone = false;
      setProgressPct(4);

      const nextStep = TC_DELETE_GUIDE_STEPS[currentStep + 1];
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
      const duration = step.mutedDurationMs || 6000;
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

  const activeStep = TC_DELETE_GUIDE_STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-[150] print:hidden bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border-2 border-rose-300 w-full max-w-3xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-950 via-rose-950 to-slate-950 text-white px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b-2 border-rose-400 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300 shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-wide">
                {isKn
                  ? 'TC ನೀಡಿದ ಮಗುವನ್ನು ಡಾಟಾಬೇಸ್‌ನಿಂದ ಡಿಲೀಟ್ ಮಾಡುವ ಮಾರ್ಗದರ್ಶಿ'
                  : 'How to Delete TC-Issued Student from Database'}
              </h2>
              <p className="text-[11px] text-rose-200 font-semibold">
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
                    ? 'bg-rose-500 text-white shadow'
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
              <TcDeleteAnimatedStepScreen
                stepIndex={currentStep}
                animated={true}
                progressPct={progressPct}
                sampleStudentName={studentName}
              />

              {/* Timeline Bar */}
              <div className="grid grid-cols-5 gap-1.5">
                {TC_DELETE_GUIDE_STEPS.map((st, idx) => (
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
                            ? 'bg-rose-600'
                            : 'w-0'
                        }`}
                        style={idx === currentStep ? { width: `${progressPct}%` } : undefined}
                      />
                    </div>
                    <div
                      className={`mt-1 text-[10px] font-black text-center ${
                        idx === currentStep ? 'text-rose-900' : 'text-slate-500'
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
                  <h3 className="text-sm sm:text-base font-black text-slate-950">
                    {isKn ? activeStep.titleKn : activeStep.titleEn}
                  </h3>
                  {isSpeakingNow && voiceNarration && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-900 border border-rose-200 text-[11px] font-black">
                      <Volume2 className="w-3.5 h-3.5 text-rose-600 animate-pulse" />
                      <span>{isKn ? 'ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಲಾಗುತ್ತಿದೆ...' : 'Speaking...'}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                  {isKn ? activeStep.descKn : activeStep.descEn}
                </p>
                <div className="text-[11px] font-bold text-rose-950 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  💡 {isKn ? activeStep.tipKn : activeStep.tipEn}
                </div>
              </div>

              {/* Player Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3 rounded-2xl">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (currentStep === TC_DELETE_GUIDE_STEPS.length - 1 && !isPlaying) {
                        setCurrentStep(0);
                        setIsPlaying(true);
                      } else {
                        setIsPlaying((p) => !p);
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer transition"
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
                      setCurrentStep((prev) => Math.min(TC_DELETE_GUIDE_STEPS.length - 1, prev + 1));
                      setIsPlaying(true);
                    }}
                    disabled={currentStep === TC_DELETE_GUIDE_STEPS.length - 1}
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
              {TC_DELETE_GUIDE_STEPS.map((st, idx) => (
                <div
                  key={st.stepNumber}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-rose-700 text-white font-black text-xs flex items-center justify-center shrink-0">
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 text-[11px] font-black cursor-pointer transition"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{isKn ? 'ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ' : 'Listen'}</span>
                    </button>
                  </div>

                  <TcDeleteAnimatedStepScreen
                    stepIndex={idx}
                    animated={false}
                    sampleStudentName={studentName}
                  />

                  <p className="text-xs sm:text-sm text-slate-700 font-semibold leading-relaxed">
                    {isKn ? st.descKn : st.descEn}
                  </p>
                  <div className="text-[11px] font-bold text-rose-950 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
                    💡 {isKn ? st.tipKn : st.tipEn}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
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
