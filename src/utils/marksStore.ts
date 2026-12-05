/**
 * Marks & Examination Store for Active Karnataka Schools
 * Firebase Firestore is the Authoritative Single Source of Truth
 * Structure: schools/{diseCode}/examMarks/{studentId}
 */

import { Student, StudentClass, SubjectMarksRecord, StudentExamMarks, SchoolMedium, CoCurricularRecord, isCwsnExempted, isCwsnStudent } from '../types';
import { getSubjectsForMediumAndClass, getMaxMarksForMediumAndClass } from '../data/subjectConfig';
import { calculateGrade, calculateSubjectGrade } from '../data/demoData';
import { db } from '../lib/firebase';
import { collection, doc, setDoc, getDocs, onSnapshot, writeBatch } from 'firebase/firestore';
import { cleanForFirestore } from './studentStore';
import { dbPut, dbPutBatch } from '../lib/indexedDb';
import { srmsSyncEngine } from './srmsSyncEngine';

const getMarksStorageKey = (diseCode: string, academicYear?: string) => {
  return academicYear ? `kseab_real_exam_marks_${diseCode}_${academicYear}` : `kseab_real_exam_marks_${diseCode}`;
};

export interface ClassExamProgress {
  classStandard: StudentClass;
  totalStudents: number;
  fa1Percent: number;
  fa2Percent: number;
  sa1Percent: number;
  fa3Percent: number;
  fa4Percent: number;
  sa2Percent: number;
  overallPercent: number;
}

export const getRealMarksFromLocal = (
  diseCode: string,
  academicYear?: string
): Record<string, StudentExamMarks> => {
  try {
    if (academicYear) {
      const yearRaw = localStorage.getItem(getMarksStorageKey(diseCode, academicYear));
      if (yearRaw) {
        return JSON.parse(yearRaw);
      }
    }
    const raw = localStorage.getItem(getMarksStorageKey(diseCode));
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Error loading marks from local cache:', err);
    return {};
  }
};

export const saveRealMarksToLocal = (
  diseCode: string,
  marksMap: Record<string, StudentExamMarks>,
  academicYear?: string
): void => {
  try {
    localStorage.setItem(getMarksStorageKey(diseCode), JSON.stringify(marksMap));
    if (academicYear) {
      localStorage.setItem(getMarksStorageKey(diseCode, academicYear), JSON.stringify(marksMap));
    }
  } catch (err) {
    console.warn('Error saving marks to local cache:', err);
  }

  // Persist to offline IndexedDB storage
  try {
    const list = Object.entries(marksMap).map(([studentId, marks]) => ({
      ...marks,
      id: `${diseCode}_${studentId}`,
      diseCode,
      studentId,
    }));
    if (list.length > 0) {
      dbPutBatch('marks', list).catch((err) => {
        console.warn('IndexedDB saveRealMarksToLocal notice:', err);
      });
    }
  } catch (err) {
    console.warn('IndexedDB marks batching error:', err);
  }
};

/**
 * Load exam marks authoritative from Firestore
 */
export const loadSchoolMarks = async (
  schoolIdOrDise: string,
  explicitDise?: string,
  academicYear?: string
): Promise<Record<string, StudentExamMarks>> => {
  const diseCode = explicitDise || schoolIdOrDise;
  if (!diseCode) return {};

  try {
    const colRef = collection(db, 'schools', diseCode, 'examMarks');
    const snap = await getDocs(colRef);

    if (!snap.empty) {
      const marksMap: Record<string, StudentExamMarks> = {};
      snap.forEach((d) => {
        const item = d.data() as StudentExamMarks;
        if (!academicYear || !item.academicYear || item.academicYear === academicYear) {
          marksMap[d.id] = item;
        }
      });
      saveRealMarksToLocal(diseCode, marksMap, academicYear);
      return marksMap;
    }

    // Check if empty in Firestore but local cache has entries (migrate local to Firestore)
    const local = getRealMarksFromLocal(diseCode, academicYear);
    const keys = Object.keys(local);
    if (keys.length > 0) {
      console.info(`Migrating ${keys.length} student marks to Firestore for DISE: ${diseCode}`);
      const batch = writeBatch(db);
      keys.forEach((stdId) => {
        const ref = doc(db, 'schools', diseCode, 'examMarks', stdId);
        batch.set(ref, cleanForFirestore(local[stdId]));
      });
      await batch.commit().catch(() => {});
      return local;
    }

    return {};
  } catch (err) {
    console.warn('Firestore load marks notice, using local cache:', err);
    return getRealMarksFromLocal(diseCode, academicYear);
  }
};

/**
 * Real-time listener for school exam marks
 */
export const subscribeSchoolMarks = (
  diseCode: string,
  onUpdate: (marks: Record<string, StudentExamMarks>) => void,
  academicYear?: string
): (() => void) => {
  if (!diseCode) return () => {};

  const colRef = collection(db, 'schools', diseCode, 'examMarks');
  return onSnapshot(
    colRef,
    (snap) => {
      const map: Record<string, StudentExamMarks> = {};
      snap.forEach((d) => {
        const item = d.data() as StudentExamMarks;
        if (!academicYear || !item.academicYear || item.academicYear === academicYear) {
          map[d.id] = item;
        }
      });
      saveRealMarksToLocal(diseCode, map, academicYear);
      onUpdate(map);
    },
    (err) => {
      console.warn('Real-time marks listener notice:', err);
      onUpdate(getRealMarksFromLocal(diseCode, academicYear));
    }
  );
};

/**
 * Save marks for a student directly to Firestore & local cache
 */
export const saveStudentMarks = async (
  schoolIdOrDise: string,
  diseCode: string,
  studentMarks: StudentExamMarks,
  academicYear?: string
): Promise<void> => {
  const targetDise = diseCode || schoolIdOrDise;
  const currentYear = academicYear || studentMarks.academicYear || '2026-27';
  const cleanMarks: StudentExamMarks = {
    ...studentMarks,
    diseCode: targetDise,
    academicYear: currentYear,
    updatedAt: new Date().toISOString(),
  };

  // 1. Immediately write to offline IndexedDB
  try {
    await dbPut('marks', {
      ...cleanMarks,
      id: `${targetDise}_${studentMarks.studentId}`,
      diseCode: targetDise,
      studentId: studentMarks.studentId,
    });
  } catch (idbErr) {
    console.warn('IndexedDB write error for marks:', idbErr);
  }

  // 2. Write to Firestore safely if online, otherwise enqueue for sync
  let firestoreSuccess = false;
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const docRef = doc(db, 'schools', targetDise, 'examMarks', studentMarks.studentId);
      await setDoc(docRef, cleanForFirestore(cleanMarks));
      firestoreSuccess = true;
    } catch (err) {
      console.warn('Firestore saveStudentMarks network notice (saved in local cache & queued):', err);
    }
  }

  if (!firestoreSuccess) {
    await srmsSyncEngine.enqueueOperation(
      'MARKS_UPSERT',
      targetDise,
      studentMarks.studentId,
      cleanMarks,
      currentYear
    );
  }

  // 3. Update local cache
  const current = getRealMarksFromLocal(targetDise, currentYear);
  current[studentMarks.studentId] = cleanMarks;
  saveRealMarksToLocal(targetDise, current, currentYear);
};

/**
 * Reset all marks for an academic year (used during student promotion to a fresh academic year)
 */
export const resetSchoolMarksForAcademicYear = async (
  diseCode: string,
  academicYear: string
): Promise<void> => {
  try {
    localStorage.removeItem(getMarksStorageKey(diseCode, academicYear));
    localStorage.setItem(getMarksStorageKey(diseCode, academicYear), JSON.stringify({}));
  } catch (err) {
    console.warn('Error resetting marks in local cache:', err);
  }
};

/**
 * Calculates exam entry completion percentages for each of the 10 classes
 */
export const calculateClasswiseExamProgress = (
  students: Student[],
  marksMap: Record<string, StudentExamMarks>
): ClassExamProgress[] => {
  const classes: StudentClass[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  return classes.map((cls) => {
    const classStudents = students.filter((s) => s.classStandard === cls);
    const total = classStudents.length;

    if (total === 0) {
      return {
        classStandard: cls,
        totalStudents: 0,
        fa1Percent: 0,
        fa2Percent: 0,
        sa1Percent: 0,
        fa3Percent: 0,
        fa4Percent: 0,
        sa2Percent: 0,
        overallPercent: 0,
      };
    }

    let fa1Count = 0;
    let fa2Count = 0;
    let sa1Count = 0;
    let fa3Count = 0;
    let fa4Count = 0;
    let sa2Count = 0;

    classStudents.forEach((st) => {
      const entry = marksMap[st.id];
      if (entry && entry.subjects) {
        const subList = Object.values(entry.subjects);
        if (subList.some((s) => s.fa1 !== null && s.fa1 !== undefined)) fa1Count++;
        if (subList.some((s) => s.fa2 !== null && s.fa2 !== undefined)) fa2Count++;
        if (subList.some((s) => s.sa1 !== null && s.sa1 !== undefined)) sa1Count++;
        if (subList.some((s) => s.fa3 !== null && s.fa3 !== undefined)) fa3Count++;
        if (subList.some((s) => s.fa4 !== null && s.fa4 !== undefined)) fa4Count++;
        if (subList.some((s) => s.sa2 !== null && s.sa2 !== undefined)) sa2Count++;
      }
    });

    const fa1Percent = Math.round((fa1Count / total) * 100);
    const fa2Percent = Math.round((fa2Count / total) * 100);
    const sa1Percent = Math.round((sa1Count / total) * 100);
    const fa3Percent = Math.round((fa3Count / total) * 100);
    const fa4Percent = Math.round((fa4Count / total) * 100);
    const sa2Percent = Math.round((sa2Count / total) * 100);

    const overallPercent = Math.round(
      (fa1Percent + fa2Percent + sa1Percent + fa3Percent + fa4Percent + sa2Percent) / 6
    );

    return {
      classStandard: cls,
      totalStudents: total,
      fa1Percent,
      fa2Percent,
      sa1Percent,
      fa3Percent,
      fa4Percent,
      sa2Percent,
      overallPercent,
    };
  });
};

export interface CalculatedStudentResult {
  student: Student;
  subjects: {
    code: string;
    subjectName: string;
    kannadaName: string;
    maxMarks: number;
    faMax: number;
    saMax: number;
    fa1: number | null;
    fa2: number | null;
    sa1: number | null;
    fa3: number | null;
    fa4: number | null;
    sa2: number | null;
    total: number;
    grade: string;
  }[];
  totalMarks: number;
  maxTotalMarks: number;
  percentage: number;
  overallGrade: string;
  resultStatus: 'PROMOTED' | 'ELIGIBLE FOR SUPPLEMENTARY' | 'DETAINED' | 'CWSN';
  isEntered: boolean;
}

const isValidNum = (val: any): boolean =>
  val !== undefined && val !== null && val !== '' && !isNaN(Number(val));

/**
 * Converts a single exam mark strictly into its official Karnataka CCE weightage:
 * - Class 1-5: FA (out of 20 -> 15%), SA (out of 50 -> 20%), floored integer
 * - Class 6-8: FA (out of 20 -> 10%), SA (out of 50 -> 30%), floored integer
 * - Class 9-10: FL -> FA 12.5% / SA 37.5%; other subjects -> FA 10% / SA 30%
 */
const convertExamMarkToWeightage = (
  exam: 'fa1' | 'fa2' | 'sa1' | 'fa3' | 'fa4' | 'sa2',
  rawVal: any,
  pctVal: any,
  classNum: number,
  subjectCode: string
): number | null => {
  const isPrimary = classNum <= 5;
  const isHighSchoolFL = (classNum === 9 || classNum === 10) && subjectCode === 'FL';
  const isSa = exam === 'sa1' || exam === 'sa2';

  const prescribedMax = isPrimary
    ? isSa
      ? 20
      : 15
    : isHighSchoolFL
    ? isSa
      ? 37.5
      : 12.5
    : isSa
    ? 30
    : 10;

  const rawMax = isSa ? 50 : 20;
  const hasRaw = isValidNum(rawVal);
  const hasPct = isValidNum(pctVal);

  // If pctVal is present (and not a stale 0 when rawVal > 1), use/normalize pctVal
  if (hasPct && !(Number(pctVal) === 0 && hasRaw && Number(rawVal) > 1)) {
    const p = Number(pctVal);
    if (p < 0) return 0;

    if (isHighSchoolFL) {
      if (p > prescribedMax && p <= rawMax) {
        return Math.min(prescribedMax, Number(((p * prescribedMax) / rawMax).toFixed(1)));
      }
      return Math.min(prescribedMax, Number(p.toFixed(1)));
    }

    const pf = Math.floor(p);
    // Guard: if raw mark out of 20 or 50 was inadvertently stored inside *_pct, convert it
    if (!isSa && pf > prescribedMax && pf <= 20) {
      return Math.min(prescribedMax, Math.floor((pf * prescribedMax) / 20));
    }
    if (isSa && pf > prescribedMax && pf <= 50) {
      return Math.min(prescribedMax, Math.floor((pf * prescribedMax) / 50));
    }
    return Math.min(prescribedMax, pf);
  }

  // Otherwise convert from raw mark (out of 20 for FA, out of 50 for SA)
  if (hasRaw) {
    const r = Number(rawVal);
    if (r < 0) return 0;
    const clampedRaw = Math.min(rawMax, Math.max(0, r));
    if (isHighSchoolFL) {
      return Math.min(prescribedMax, Number(((clampedRaw * prescribedMax) / rawMax).toFixed(1)));
    }
    return Math.min(prescribedMax, Math.floor((Math.floor(clampedRaw) * prescribedMax) / rawMax));
  }

  return null;
};

export const getStudentCalculatedResult = (
  student: Student,
  medium: SchoolMedium,
  marksMap: Record<string, StudentExamMarks>,
  rollNo: number = 1
): CalculatedStudentResult => {
  void rollNo;
  const classNum = Number(student.classStandard) || 5;
  const configs = getSubjectsForMediumAndClass(medium, classNum);
  const maxTotal = getMaxMarksForMediumAndClass(medium, classNum);
  const entry = marksMap[student.id];

  const hasAnyEntered =
    entry &&
    entry.subjects &&
    Object.values(entry.subjects).some(
      (s) =>
        isValidNum(s.fa1) ||
        isValidNum(s.fa1_pct) ||
        isValidNum(s.fa2) ||
        isValidNum(s.fa2_pct) ||
        isValidNum(s.sa1) ||
        isValidNum(s.sa1_pct) ||
        isValidNum(s.fa3) ||
        isValidNum(s.fa3_pct) ||
        isValidNum(s.fa4) ||
        isValidNum(s.fa4_pct) ||
        isValidNum(s.sa2) ||
        isValidNum(s.sa2_pct) ||
        isValidNum(s.total)
    );

  const isMarksAllowed = student.cwsnStatus === 'MARKS_ALLOWED' || student.cwsnStatus === 'YES_MARKS';
  const isCwsn = isCwsnStudent(student.cwsnStatus) || (entry as any)?.isCwsnExempt;
  const isExempted = isMarksAllowed ? false : (isCwsnExempted(student.cwsnStatus) || (entry as any)?.isCwsnExempt);

  const isPrimary = classNum <= 5;

  const subjects = configs.map((cfg) => {
    const sEntry =
      entry?.subjects?.[cfg.code] ||
      (cfg.code === 'MATH'
        ? entry?.subjects?.['MATHS']
        : cfg.code === 'MATHS'
        ? entry?.subjects?.['MATH']
        : cfg.code === 'SCI'
        ? entry?.subjects?.['SCIENCE']
        : cfg.code === 'SOC'
        ? entry?.subjects?.['SOCIAL SCIENCE']
        : undefined);

    const isHighSchoolFL = (classNum === 9 || classNum === 10) && cfg.code === 'FL';
    const faMax = isPrimary ? 15 : isHighSchoolFL ? 12.5 : 10;
    const saMax = isPrimary ? 20 : isHighSchoolFL ? 37.5 : 30;

    const fa1 = convertExamMarkToWeightage('fa1', sEntry?.fa1, sEntry?.fa1_pct, classNum, cfg.code);
    const fa2 = convertExamMarkToWeightage('fa2', sEntry?.fa2, sEntry?.fa2_pct, classNum, cfg.code);
    const sa1 = convertExamMarkToWeightage('sa1', sEntry?.sa1, sEntry?.sa1_pct, classNum, cfg.code);
    const fa3 = convertExamMarkToWeightage('fa3', sEntry?.fa3, sEntry?.fa3_pct, classNum, cfg.code);
    const fa4 = convertExamMarkToWeightage('fa4', sEntry?.fa4, sEntry?.fa4_pct, classNum, cfg.code);
    const sa2 = convertExamMarkToWeightage('sa2', sEntry?.sa2, sEntry?.sa2_pct, classNum, cfg.code);

    const hasAnyExamMarks =
      fa1 !== null ||
      fa2 !== null ||
      sa1 !== null ||
      fa3 !== null ||
      fa4 !== null ||
      sa2 !== null;

    const hasDirectTotal = isValidNum(sEntry?.total);
    const hasAnyMarks = hasAnyExamMarks || hasDirectTotal;

    const rawSum = hasAnyExamMarks
      ? (fa1 || 0) + (fa2 || 0) + (sa1 || 0) + (fa3 || 0) + (fa4 || 0) + (sa2 || 0)
      : hasDirectTotal
      ? Math.max(0, Number(sEntry!.total))
      : 0;

    const total = Number(Math.min(cfg.maxMarks, rawSum).toFixed(1));

    const grade = isExempted ? 'Exempt' : hasAnyMarks ? calculateSubjectGrade(total, cfg.maxMarks) : '-';

    return {
      code: cfg.code,
      subjectName: cfg.subjectName,
      kannadaName: cfg.kannadaName,
      maxMarks: cfg.maxMarks,
      faMax,
      saMax,
      fa1,
      fa2,
      sa1,
      fa3,
      fa4,
      sa2,
      total,
      grade,
    };
  });

  const totalMarks = Number(subjects.reduce((sum, s) => sum + s.total, 0).toFixed(1));
  const percentage = maxTotal > 0 ? Number(((totalMarks / maxTotal) * 100).toFixed(2)) : 0;
  const overallGrade = isExempted ? 'Exempt' : (hasAnyEntered && totalMarks > 0) ? calculateGrade(percentage) : '-';

  const resultStatus: 'PROMOTED' | 'ELIGIBLE FOR SUPPLEMENTARY' | 'DETAINED' | 'CWSN' =
    isCwsn
      ? 'PROMOTED'
      : !hasAnyEntered
      ? ('-' as any)
      : percentage >= 30
      ? 'PROMOTED'
      : 'DETAINED';

  return {
    student,
    subjects,
    totalMarks,
    maxTotalMarks: maxTotal,
    percentage,
    overallGrade,
    resultStatus,
    isEntered: !!hasAnyEntered,
  };
};
