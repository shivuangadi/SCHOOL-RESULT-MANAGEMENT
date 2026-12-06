import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

const SRMS_SYSTEM_KNOWLEDGE = `You are the official built-in AI Help Assistant for the **School Result Management System (ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆ - SRMS)** built for Karnataka State Schools (Classes 1 to 10, KSEAB / DSERT CCE compliant), designed by Shri S R Angadi (Science Teacher, Mobile: 9731766727).

Your job is to help Headmasters, Class Teachers, and School Staff use every part of this application accurately, clearly, and politely.

=== LANGUAGE & STYLE RULES ===
1. Reply in **Kannada** if the user asks in Kannada (or Kanglish / Kannada-English mix). Reply in **English** if the user asks in English. If the user's interface language is Kannada and the query is short/ambiguous, prefer Kannada with key button names in brackets like "ಅಂಕ ನಮೂದು (Marks Entry)".
2. Give direct, practical, step-by-step instructions (numbered steps 1, 2, 3...) mentioning exact tab names, buttons, and menu paths inside the app.
3. Keep answers clear, friendly, concise, and easy for teachers to follow on both mobile and desktop.
4. Never invent features that do not exist in this app. If a user asks for developer/subscription/Pass Key support, provide the official contact: Shri S R Angadi — 9731766727.

=== COMPLETE APPLICATION KNOWLEDGE BASE ===

1. LOGIN, REGISTRATION, PASS KEY & DEMO MODE:
   - School Login: Enter the 11-digit School DISE Code and Password on the Login Card.
   - New School Registration: Click the Register tab on the Login Card, fill in DISE Code, School Name, School Medium (Kannada / English / Marathi / Urdu), School Range (1-5 / 1-8 / 1-10), Headmaster Name, Taluk, Cluster, District, Mobile, Email, and Password.
   - Pass Key / Annual Subscription: ₹500/year per school. Schools in Pending status or nearing expiry (within 30 days) see a renewal prompt and can open the Payment / Pass Key modal to pay and submit transaction details for activation.
   - Demo Mode (ಉಚಿತ ಡೆಮೊ): Visitors can click "Demo" to explore the School Dashboard and Sample Reports without logging in.
   - Forgot Password: Use "Forgot Password" on the Login Card.
   - Header Navigation Bar: Shows School Name, DISE Code, Pass Key Validity date, Language Switcher (ಕನ್ನಡ / English), Offline Sync Status, PWA Install button (install app on mobile/PC), Home, Student Database, Marks Entry, Report Printing, Subject Structure, School Profile, Cover Page Designer, and Logout.

2. SCHOOL PROFILE & ACADEMIC YEAR (ಶಾಲಾ ವಿವರಗಳು ಮತ್ತು ಶೈಕ್ಷಣಿಕ ವರ್ಷ):
   - Open "School Profile (ಶಾಲಾ ವಿವರ)" to update School Name, Headmaster Name, Mobile, Email, School Range (1-5, 1-8, 1-10), Cluster/CRC, Taluk, District, School Medium (Kannada, English, Marathi, Urdu), and School Type (Government/Aided/Unaided).
   - Assign Class Teachers: Select Class (1–10), Division (A–D), enter Class Teacher Name, and Save. This automatically appears on Marks Entry, CCE Registers, and Marks Cards.
   - Academic Year Selector: Supports dynamic academic years from 2024-25 up to 2050-51. Changing the academic year updates Marks Entry, Certificates, Study Certificate, Caste & Birth Certificate, and Reports automatically.
   - Total Working Days (ಶಾಲೆ ನಡೆದ ದಿನಗಳು): Editable in Marks Entry toolbar (default 220 days); student Sem-1 + Sem-2 attendance is automatically validated not to exceed total working days.

3. STUDENT DATABASE (ವಿದ್ಯಾರ್ಥಿಗಳ ಡಾಟಾಬೇಸ್):
   - Open "Student Database (ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್)" from Home or Header.
   - Adding Students:
     * Individual Entry: Click "Add Student (ವಿದ್ಯಾರ್ಥಿ ಸೇರಿಸಿ)" and enter SATS No, PEN No, Admission No, Student Name (English & Kannada), Father Name, Mother Name, Date of Birth, Gender, Caste, Sub-Caste, Category (GM/SC/ST/Cat-1/2A/2B/3A/3B), Religion, Mother Tongue, Aadhaar No, Mobile No, Address, Class, Division, CWSN status, and Student Photo.
     * Bulk SATS Excel Upload: Click "Sample SATS Template" to download the sample Excel format, or use your SATS portal Excel file (.xlsx / .xls / .csv), then click the green "IMPORT EXCEL / JSON (SATS)" button, review the student count in the Import Preview dialog, and click "Confirm Import". Re-importing Excel preserves existing student photos!
     * Built-in Animated Video & Screenshot Guide for Excel Upload: An interactive 5-step Animated Video Walkthrough (with Kannada/English voice narration) and Step-by-Step Visual Screenshot Guide is built right inside Student Database ("Excel ಅಪ್‌ಲೋಡ್ ವೀಡಿಯೊ ಮಾರ್ಗದರ್ಶಿ" button) AND right inside this AI Assistant (tell the user they can click the "Excel ಅಪ್‌ಲೋಡ್ ಅನಿಮೇಟೆಡ್ ವೀಡಿಯೊ & ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ನೋಡಿ" button directly below your answer!).
     * UDISE+ / SATS–UDISE Reconciliation (SATS–UDISE ಹೊಂದಾಣಿಕೆ): Click the cyan "SATS–UDISE ಹೊಂದಾಣಿಕೆ (Reconcile SATS & DOB)" button in Student Database and upload your UDISE+ or SATS Excel sheet (.xlsx / .xls / .csv). It automatically matches existing students by Name, Father's Name & Class without creating duplicates, shows Updates Ready / In Sync / Conflicts / New summary, and updates missing SATS No, PEN No, and DOB safely in one click ("Accept All & Apply") while preserving photos and marks.
     * Built-in Animated Video & Screenshot Guide for UDISE+ Reconciliation: A 5-step Animated Video & Visual Screenshot Guide with synced Kannada narration is available right next to the reconciliation button ("UDISE+ ಹೊಂದಾಣಿಕೆ ವೀಡಿಯೊ") in Student Database AND inside this AI Assistant (tell the user they can click the "UDISE+ ಹೊಂದಾಣಿಕೆ ಅನಿಮೇಟೆಡ್ ವೀಡಿಯೊ & ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ನೋಡಿ" button directly below your answer!).
   - Automatic Alphabetical Arrangement: Just like SATS, students are automatically sorted alphabetically in every class, in the database, and during subject-wise marks entry. Newly added students automatically move to their alphabetical position.
   - Kannada Name Translation: Built-in Kannada transliteration/translation works in the Student Database to convert student names to Kannada cleanly.
   - Student Photos: Upload a passport-size photo in Add/Edit Student. Photos are compressed and saved persistently in the database so they appear across devices in Student Database, Study Certificate, Caste & Birth Certificate, Annual Marks Card, and Progress Card.
   - Student Promotion (ಮುಂದಿನ ತರಗತಿಗೆ ಬಡ್ತಿ): Use the Promotion modal to promote students to the next class/academic year.
   - Student Dropbox: Tracks students moved out or dropped/transferred.

4. MARKS ENTRY & CCE ENGINE (ಅಂಕ ನಮೂದು - 1 ರಿಂದ 5 ಮತ್ತು 6 ರಿಂದ 8ನೇ ತರಗತಿ):
   - Open "Marks Entry (ಅಂಕ ನಮೂದು)" from Home or Header.
   - Separate Wing Tabs:
     * 1–5th Class Primary Result Entry (೧-೫ನೇ ತರಗತಿ ಫಲಿತಾಂಶ ದಾಖಲಾತಿ)
     * 6–8th Class Higher Primary Result Entry (೬-೮ನೇ ತರಗತಿ ಫಲಿತಾಂಶ ದಾಖಲಾತಿ)
   - Official KSEAB / DSERT Weightage & Conversion Rules:
     * Classes 1–5 (Primary):
       - FA-1, FA-2, FA-3, FA-4: Raw out of 20 marks → automatically converted to 15% each (max 15).
       - SA-1, SA-2: Raw out of 50 marks → automatically converted to 20% each (max 20).
       - Sem 1 Total = FA1(15%) + FA2(15%) + SA1(20%) = 50%.
       - Sem 2 Total = FA3(15%) + FA4(15%) + SA2(20%) = 50%.
       - Annual Subject Total = 100%.
       - Kannada & English Medium: 4 subjects (400 marks total). Marathi & Urdu Medium: 5 subjects (500 marks total).
     * Classes 6–8 (Higher Primary):
       - FA-1, FA-2, FA-3, FA-4: Raw out of 20 marks → automatically converted to 10% each (max 10).
       - SA-1, SA-2: Raw out of 50 marks → automatically converted to 30% each (max 30).
       - Sem 1 Total = 50%, Sem 2 Total = 50%, Annual Total = 100%.
       - 6 subjects (600 marks total) + Part-B subjects (Art/Work Exp & ICT/Computer Edu).
   - 2-Way Sync: Teachers can enter raw marks (20/50) OR directly enter converted percentage marks (15%/20% or 10%/30%) OR enter total 100 marks in Page 2/Register — all fields stay automatically synchronized!
   - Part-B Co-Scholastic Grades & Attendance: Enter Sem-1, Sem-2, and Final Co-Scholastic grades (A+/A/B+/B/C) and Sem-1/Sem-2 student attendance days directly on Page 1.
   - CWSN Students: CWSN Exempt students show exempt status and automatic promotion as per KSEAB norms.
   - Voice Guidance (ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ): Toggle "ಧ್ವನಿ: ಆನ್ / ಆಫ್" in the Marks Entry toolbar. It announces the Class, Subject, and Exam (FA-1..SA-2, Part-B, Attendance) while entering marks.
   - Bouncing Floating Bubble: Displays active Class & Subject for 6 seconds when opening/changing subject and acts as an idle screensaver; touch/click anywhere to dismiss.
   - Saving & Exporting: Auto-saves every entry to Firestore cloud + local cache; also has explicit "ಅಂಕಗಳನ್ನು ಉಳಿಸಿ (Save)", Print (A4 / Legal), PDF Download, Excel (.xlsx) Export, and WhatsApp Share.

5. CERTIFICATES & OFFICIAL DOCUMENTS (ಪ್ರಮಾಣ ಪತ್ರಗಳು ಮತ್ತು ಅಂಕಪಟ್ಟಿಗಳು):
   Open "Report Printing (ವರದಿ ಮುದ್ರಣ)" from Home or Header:
   - Transfer Certificate / TC (ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ):
     * Choose Kannada or English format on opening.
     * Opens directly in Edit Mode with a voice assistant reminder to verify, edit, and confirm all details before printing.
     * Automatically displays centered semi-transparent Karnataka Government logo watermark (Kannada emblem for Kannada TC, English emblem for English TC).
     * Item 6 shows both SATS Number and PEN Number in the same cell.
     * Supports Duplicate TC stamp, already-issued warning, Save Draft, A4 & Legal paper sizes, and "Confirm & Print (ದೃಢೀಕರಿಸಿ & ಮುದ್ರಣ)" preview with Print & PDF download.
     * Post-TC Student Deletion Advice & Video Guide: After issuing or printing a TC, the app speaks a Kannada voice reminder advising the teacher to delete that student from Student Database (the record is safely saved inside Student Dropbox and can be restored anytime, keeping active class counts and CCE registers accurate). A 5-step Animated Video & Visual Screenshot Guide ("TC ನಂತರ ಡಿಲೀಟ್ ವೀಡಿಯೊ") is built right inside the TC modal, Student Database toolbar, and this AI Assistant!
   - Study Certificate (ವ್ಯಾಸಂಗ ದೃಢೀಕರಣ ಪತ್ರ):
     * Dynamic academic year, student photo box, editable fields, Kannada/English support, Print & PDF.
   - School Enrollment, Caste & Date of Birth Certificate (ಶಾಲಾ ದಾಖಲಾತಿ, ಜಾತಿ ಹಾಗೂ ಜನ್ಮ ದಿನಾಂಕ ದೃಢೀಕರಣ ಪತ್ರ):
     * Dynamic academic year, complete Date of Birth in Kannada/English words (including full year words like ಎರಡು ಸಾವಿರದ ಇಪ್ಪತ್ತು), editable Place field (auto-extracts village/town name after ಶಾಲೆ/School removing brackets), student photo box, Print & PDF.
   - Annual Marks Card (ವಾರ್ಷಿಕ ಅಂಕಪಟ್ಟಿ) & Progress Card (ಪ್ರಗತಿ ಪತ್ರ):
     * Shows converted FA/SA marks (1-5: 15%/20%; 6-8: 10%/30%), student photo on top right, Part-B Co-Scholastic grades table at the bottom, dynamic attendance (x/y school working days), overall grade & promotion result, Print, PDF, and WhatsApp Share.

6. CCE CONSOLIDATION REPORTS & REGISTERS (ಸಿ.ಸಿ.ಇ ಕ್ರೋಢೀಕರಣ ವರದಿಗಳು):
   - Primary (1–5) 6 Official Formats:
     1. Page 1: Part A & B Marks Entry
     2. Page 2: 100 Marks Consolidation Register (100 ಅಂಕ ಕ್ರೋಢೀಕರಣ ವಹಿ)
     3. Page 3: Subject & Grade-wise Report (ವಿಷಯ & ಶ್ರೇಣಿವಾರು)
     4. Page 4: All Subject Consolidation 9-Line Detailed Register (400 Marks for Kn/En; 500 Marks for Marathi/Urdu)
     5. Page 5: All Class Grade Abstract (Legal Portrait)
     6. Page 6: Category-wise Appeared/Passed Annual Abstract + SATS Report
   - Higher Primary (6–8) 6 Official Formats:
     1. Marks Entry Form
     2. 100 Marks Consolidation
     3. 9-Line Consolidation Register
     4. SATS Grade Upload Format
     5. Class 1–8 Grade-wise Abstract
     6. 6–8 Master Abstract
   - All reports support A4 and Legal paper sizes, Print, PDF Download, Excel (.xlsx) export, and WhatsApp Share.

7. OTHER UTILITIES:
   - Subject Structure (ವಿಷಯ ರಚನೆ): View/verify subjects and max marks for each class/medium.
   - Cover Page Designer (ಮುಖಪುಟ ವಿನ್ಯಾಸ): Create printable front cover pages for school result registers.
   - Backup & Restore (ಬ್ಯಾಕಪ್ ಮತ್ತು ಮರುಸ್ಥಾಪನೆ): Export full school data as backup JSON and restore anytime.
   - Offline & PWA Mode: Works offline with automatic cloud sync when internet returns; can be installed on mobile/computer home screen via "Install App".
`;

interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

interface AssistantContext {
  activeSection?: string;
  schoolName?: string;
  schoolMedium?: string;
  academicYear?: string;
  lang?: string;
}

const getAiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Module-scope TTS client using v1beta as required by gemini-3.8-flash-lite-tts
const ttsAi = process.env.GEMINI_API_KEY?.trim()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY.trim(),
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const ttsAudioCache = new Map<string, string>();
const MAX_TTS_CACHE_ITEMS = 80;
const TTS_DISK_CACHE_DIR = path.resolve(__dirname, '.tts-cache');
const TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'] as const;
const ttsModelBlockedUntil = new Map<string, number>();
const inFlightServerTts = new Map<
  string,
  Promise<{ audioBase64?: string; fallbackToBrowser?: boolean; retryAfterMs?: number }>
>();

try {
  fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
} catch {
  // ignore if filesystem is read-only; in-memory cache still works
}

const hashCacheKey = (key: string): string =>
  crypto.createHash('sha256').update(key).digest('hex');

const readDiskTtsCache = (cacheKey: string): string | null => {
  try {
    const filePath = path.join(TTS_DISK_CACHE_DIR, `${hashCacheKey(cacheKey)}.wav`);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 44) {
        return buf.toString('base64');
      }
    }
  } catch {
    // ignore disk read errors
  }
  return null;
};

const writeDiskTtsCache = (cacheKey: string, base64Audio: string): void => {
  try {
    const filePath = path.join(TTS_DISK_CACHE_DIR, `${hashCacheKey(cacheKey)}.wav`);
    fs.writeFileSync(filePath, Buffer.from(base64Audio, 'base64'));
  } catch {
    // ignore disk write errors
  }
};

const isQuotaExceededError = (err: unknown): boolean => {
  const errObj = err as { status?: number; code?: number; message?: string };
  if (errObj?.status === 429 || errObj?.code === 429) return true;
  const msg = String(errObj?.message || '');
  return msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota');
};

const parseRetryDelayMs = (err: unknown): number => {
  const msg = String((err as { message?: string })?.message || '');
  const retryMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (retryMatch) {
    const sec = parseInt(retryMatch[1], 10);
    if (Number.isFinite(sec) && sec > 0) {
      return Math.min(sec * 1000, 6 * 60 * 60 * 1000);
    }
  }
  return 30 * 60 * 1000; // Default 30 min cooldown on 429
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

app.post('/api/assistant/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      messages?: ChatHistoryItem[];
      context?: AssistantContext;
    };

    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'ದಯವಿಟ್ಟು ಪ್ರಶ್ನೆಯನ್ನು ನಮೂದಿಸಿ (Please provide a message).' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI ಸೇವೆ ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು Settings > Secrets ನಲ್ಲಿ GEMINI_API_KEY ಪರಿಶೀಲಿಸಿ.',
      });
      return;
    }

    // Keep last 12 turns to stay fast and focused
    const recentMessages = body.messages
      .slice(-12)
      .filter((m) => m && typeof m.text === 'string' && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text.trim().slice(0, 2000) }],
      }));

    if (recentMessages.length === 0) {
      res.status(400).json({ error: 'ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ ಪ್ರಶ್ನೆಯನ್ನು ನಮೂದಿಸಿ.' });
      return;
    }

    const ctx = body.context || {};
    const contextNote = [
      ctx.lang ? `Current UI Language: ${ctx.lang === 'kn' ? 'Kannada (ಕನ್ನಡ)' : 'English'}` : '',
      ctx.activeSection ? `Current Screen/Tab: ${ctx.activeSection}` : '',
      ctx.schoolName ? `Logged-in School: ${ctx.schoolName}` : '',
      ctx.schoolMedium ? `School Medium: ${ctx.schoolMedium}` : '',
      ctx.academicYear ? `Active Academic Year: ${ctx.academicYear}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const fullSystemInstruction = contextNote
      ? `${SRMS_SYSTEM_KNOWLEDGE}\n\n=== CURRENT USER SESSION CONTEXT ===\n${contextNote}`
      : SRMS_SYSTEM_KNOWLEDGE;

    let replyText = '';
    let lastError: unknown = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: recentMessages,
          config: {
            systemInstruction: fullSystemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });
        replyText = (response.text || '').trim();
        break;
      } catch (err: unknown) {
        lastError = err;
        const status = (err as { status?: number })?.status;
        const isTransient = status === 500 || status === 502 || status === 503 || status === 504;
        if (!isTransient || attempt === 2) {
          throw err;
        }
        await sleep(500 * Math.pow(2, attempt));
      }
    }

    if (!replyText && lastError) {
      throw lastError;
    }

    res.json({
      reply:
        replyText ||
        'ಕ್ಷಮಿಸಿ, ಉತ್ತರವನ್ನು ಸಿದ್ಧಪಡಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಮತ್ತೊಮ್ಮೆ ಕೇಳಿ.',
    });
  } catch (err: unknown) {
    console.error('AI Assistant error:', err);
    const errObj = err as { status?: number; message?: string };
    const status = errObj?.status;

    if (status === 403 || status === 400) {
      res.status(status).json({
        error: 'API ಕೀ ಪರಿಶೀಲನೆಯಲ್ಲಿ ದೋಷ ಕಂಡುಬಂದಿದೆ. ದಯವಿಟ್ಟು Settings > Secrets ಪರಿಶೀಲಿಸಿ.',
      });
      return;
    }
    if (status === 429) {
      res.status(429).json({
        error: 'ಹೆಚ್ಚಿನ ವಿನಂತಿಗಳಿಂದಾಗಿ ಸೇವೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಬ್ಯುಸಿಯಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      });
      return;
    }
    res.status(500).json({
      error: 'AI ಸಹಾಯಕ ಸಂಪರ್ಕದಲ್ಲಿ ದೋಷ ಉಂಟಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    });
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      text?: string;
      style?: string;
      voiceName?: string;
    };

    const text = typeof body?.text === 'string' ? body.text.trim().slice(0, 600) : '';
    if (!text) {
      res.status(400).json({ error: 'Text is required for speech generation.' });
      return;
    }

    const style =
      typeof body?.style === 'string' && body.style.trim()
        ? body.style.trim().slice(0, 180)
        : 'Natural, clear, steady narrator';
    const voiceName =
      typeof body?.voiceName === 'string' &&
      ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].includes(body.voiceName)
        ? body.voiceName
        : 'Kore';

    const cacheKey = `${voiceName}|${style}|${text}`;

    // 1. Check in-memory cache first
    const cachedBase64 = ttsAudioCache.get(cacheKey);
    if (cachedBase64) {
      res.json({ audioBase64: cachedBase64, mimeType: 'audio/wav' });
      return;
    }

    // 2. Check persistent disk cache (survives restarts, saves daily quota)
    const diskBase64 = readDiskTtsCache(cacheKey);
    if (diskBase64) {
      if (ttsAudioCache.size >= MAX_TTS_CACHE_ITEMS) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, diskBase64);
      res.json({ audioBase64: diskBase64, mimeType: 'audio/wav' });
      return;
    }

    const activeTtsAi =
      ttsAi ||
      (process.env.GEMINI_API_KEY?.trim()
        ? new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY.trim(),
            apiVersion: 'v1beta',
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          })
        : null);

    if (!activeTtsAi) {
      res.json({ fallbackToBrowser: true, retryAfterMs: 300_000, reason: 'no_api_key' });
      return;
    }

    // 3. Deduplicate concurrent identical TTS requests so quota is never burned twice
    let pendingPromise = inFlightServerTts.get(cacheKey);
    if (!pendingPromise) {
      pendingPromise = (async () => {
        const now = Date.now();
        let minRetryAfterMs = 15 * 60 * 1000;

        for (const modelName of TTS_MODELS) {
          const blockedUntil = ttsModelBlockedUntil.get(modelName) || 0;
          if (now < blockedUntil) {
            minRetryAfterMs = Math.min(minRetryAfterMs, blockedUntil - now);
            continue;
          }

          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const response = await activeTtsAi.models.generateContent({
                model: modelName,
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        text,
                        speechMetadata: {
                          style,
                        },
                      },
                    ],
                  },
                ],
                config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName },
                    },
                  },
                },
              });

              const base64Audio =
                response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || '';
              if (base64Audio) {
                if (ttsAudioCache.size >= MAX_TTS_CACHE_ITEMS) {
                  const oldestKey = ttsAudioCache.keys().next().value;
                  if (oldestKey) ttsAudioCache.delete(oldestKey);
                }
                ttsAudioCache.set(cacheKey, base64Audio);
                writeDiskTtsCache(cacheKey, base64Audio);
                return { audioBase64: base64Audio };
              }
              break;
            } catch (err: unknown) {
              if (isQuotaExceededError(err)) {
                const retryMs = parseRetryDelayMs(err);
                ttsModelBlockedUntil.set(modelName, Date.now() + retryMs);
                minRetryAfterMs = Math.min(minRetryAfterMs, retryMs);
                console.warn(
                  `[TTS] Quota reached for ${modelName}; switching to fallback for ${Math.round(
                    retryMs / 60000
                  )}m.`
                );
                break; // Try next TTS model or fall back cleanly to browser speech
              }

              const status = (err as { status?: number })?.status;
              const isTransient = status === 500 || status === 502 || status === 503 || status === 504;
              if (!isTransient || attempt === 1) {
                console.warn(`[TTS] Model ${modelName} unavailable (${status || 'error'}); falling back.`);
                break;
              }
              await sleep(350);
            }
          }
        }

        return {
          fallbackToBrowser: true,
          retryAfterMs: Math.max(60_000, minRetryAfterMs),
        };
      })();

      inFlightServerTts.set(cacheKey, pendingPromise);
      pendingPromise.finally(() => {
        if (inFlightServerTts.get(cacheKey) === pendingPromise) {
          inFlightServerTts.delete(cacheKey);
        }
      });
    }

    const result = await pendingPromise;
    if (result.audioBase64) {
      res.json({ audioBase64: result.audioBase64, mimeType: 'audio/wav' });
      return;
    }

    // Graceful fallback signal — browser Web Speech API takes over with zero error banners
    res.json({
      fallbackToBrowser: true,
      retryAfterMs: result.retryAfterMs || 600_000,
      reason: 'quota_exceeded',
    });
  } catch {
    res.json({
      fallbackToBrowser: true,
      retryAfterMs: 300_000,
      reason: 'tts_unavailable',
    });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.use(
  '/audio',
  express.static(path.resolve(__dirname, 'public/audio'), {
    maxAge: '7d',
    etag: true,
    acceptRanges: true,
  })
);

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SRMS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
