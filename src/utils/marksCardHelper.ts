import { Student, SchoolRecord, StudentExamMarks } from '../types';
import { CO_SCHOLASTIC_ACTIVITIES, computeStudentCceDetails } from './primaryCceHelper';
import { MARATHI_URDU_CO_ACTIVITIES, computeMarathiUrduStudentCce } from './marathiUrduCceHelper';
import { HP_CO_ACTIVITIES, HP_PART_B_SUBJECTS, computeHpStudentCce, getHpCoGradeValue } from './higherPrimaryCceHelper';

export interface PartBActivityRow {
  key: string;
  nameKn: string;
  nameEn: string;
  sem1Grade: string;
  sem2Grade: string;
  finalGrade: string;
}

export interface PartBSubjectRow {
  key: string;
  nameKn: string;
  nameEn: string;
  sem1Marks: number | null;
  sem1Grade: string;
  sem2Marks: number | null;
  sem2Grade: string;
  totalMarks: number | null;
  maxMarks: number;
  finalGrade: string;
}

export interface StudentAttendanceSummary {
  attendedDays: number | null;
  sem1Attendance: number | null;
  sem2Attendance: number | null;
  totalWorkingDays: number;
  ratioText: string;
}

export interface StudentPartBSummary {
  isHigherPrimary: boolean;
  subjects: PartBSubjectRow[];
  activities: PartBActivityRow[];
}

const MARATHI_URDU_ACTIVITY_KN: Record<string, string> = {
  physical: 'ದೈಹಿಕ ಮತ್ತು ಆರೋಗ್ಯ ಶಿಕ್ಷಣ',
  art: 'ಕಲೆ ಮತ್ತು ಕರಕುಶಲತೆ',
  music: 'ಸಂಗೀತ ಮತ್ತು ನೃತ್ಯ',
  supw: 'ಸಾ.ಉ.ಉ.ಕಾ (ಕಾರ್ಯಾನುಭವ)',
  values: 'ಮೌಲ್ಯ, ವೈಯಕ್ತಿಕ ಮತ್ತು ಸಾಮಾಜಿಕ ಬೆಳವಣಿಗೆ',
};

const cleanGrade = (val?: string | null): string => {
  const trimmed = (val || '').trim();
  return trimmed && trimmed !== '-' ? trimmed : '-';
};

/**
 * Resolves dynamic attendance (attendedDays / totalWorkingDays) from examMarks,
 * localStorage working days setting, and schoolRecord.
 */
export const getDynamicStudentAttendance = (
  examMarks: StudentExamMarks | undefined,
  diseCode: string,
  activeYear: string,
  schoolRecord: SchoolRecord | null
): StudentAttendanceSummary => {
  let savedWorkingDays = 0;
  try {
    const raw =
      localStorage.getItem(`kseab_working_days_${diseCode}_${activeYear}`) ||
      (schoolRecord?.academicYear
        ? localStorage.getItem(`kseab_working_days_${diseCode}_${schoolRecord.academicYear}`)
        : null);
    if (raw) {
      const parsed = Number(raw);
      if (!isNaN(parsed) && parsed > 0) savedWorkingDays = parsed;
    }
  } catch {
    // Ignore storage read errors
  }

  const fromMarksWorking =
    examMarks?.totalWorkingDays !== undefined &&
    examMarks?.totalWorkingDays !== null &&
    Number(examMarks.totalWorkingDays) > 0
      ? Number(examMarks.totalWorkingDays)
      : 0;

  const fromCoWorking =
    examMarks?.coCurricular?.workingDays !== undefined &&
    examMarks?.coCurricular?.workingDays !== null &&
    Number(examMarks.coCurricular.workingDays) > 0
      ? Number(examMarks.coCurricular.workingDays)
      : 0;

  const fromSchoolWorking =
    (schoolRecord as any)?.workingDays !== undefined &&
    Number((schoolRecord as any).workingDays) > 0
      ? Number((schoolRecord as any).workingDays)
      : 0;

  const totalWorkingDays =
    savedWorkingDays || fromMarksWorking || fromCoWorking || fromSchoolWorking || 220;

  const sem1Attendance =
    examMarks?.sem1Attendance !== undefined &&
    examMarks?.sem1Attendance !== null &&
    !isNaN(Number(examMarks.sem1Attendance))
      ? Number(examMarks.sem1Attendance)
      : null;

  const sem2Attendance =
    examMarks?.sem2Attendance !== undefined &&
    examMarks?.sem2Attendance !== null &&
    !isNaN(Number(examMarks.sem2Attendance))
      ? Number(examMarks.sem2Attendance)
      : null;

  let attendedDays: number | null = null;
  if (
    examMarks?.attendanceDays !== undefined &&
    examMarks?.attendanceDays !== null &&
    !isNaN(Number(examMarks.attendanceDays)) &&
    Number(examMarks.attendanceDays) > 0
  ) {
    attendedDays = Number(examMarks.attendanceDays);
  } else if ((sem1Attendance || 0) + (sem2Attendance || 0) > 0) {
    attendedDays = (sem1Attendance || 0) + (sem2Attendance || 0);
  } else if (
    examMarks?.coCurricular?.attendedDays !== undefined &&
    examMarks?.coCurricular?.attendedDays !== null &&
    !isNaN(Number(examMarks.coCurricular.attendedDays)) &&
    Number(examMarks.coCurricular.attendedDays) > 0
  ) {
    attendedDays = Number(examMarks.coCurricular.attendedDays);
  } else if (examMarks?.attendanceDays === 0 && (sem1Attendance === 0 || sem2Attendance === 0)) {
    attendedDays = 0;
  }

  const ratioText = `${attendedDays !== null ? attendedDays : '-'} / ${totalWorkingDays}`;

  return {
    attendedDays,
    sem1Attendance,
    sem2Attendance,
    totalWorkingDays,
    ratioText,
  };
};

/**
 * Extracts dynamic Part B grades (and Part B subjects for Classes 6-8+)
 * directly from the student's examMarks record using the official CCE engines.
 */
export const getDynamicStudentPartB = (
  student: Student,
  medium: string,
  examMarks: StudentExamMarks | undefined
): StudentPartBSummary => {
  const classNum = Number(student.classStandard) || 5;
  const mediumLower = (medium || '').toLowerCase();

  if (classNum >= 6) {
    const computedHp = computeHpStudentCce(student, medium, examMarks || null);

    const subjects: PartBSubjectRow[] = HP_PART_B_SUBJECTS.map((subDef) => {
      const subData = computedHp.partBSubjects[subDef.key];
      return {
        key: subDef.key,
        nameKn: subDef.nameKn,
        nameEn: subDef.nameEn,
        sem1Marks: subData?.sem1 ?? null,
        sem1Grade: cleanGrade(subData?.sem1_grade),
        sem2Marks: subData?.sem2 ?? null,
        sem2Grade: cleanGrade(subData?.sem2_grade),
        totalMarks: subData?.total ?? null,
        maxMarks: subDef.maxTotal,
        finalGrade: cleanGrade(subData?.grade),
      };
    });

    const activities: PartBActivityRow[] = HP_CO_ACTIVITIES.map((act) => ({
      key: act.key,
      nameKn: act.nameKn,
      nameEn: act.nameEn,
      sem1Grade: cleanGrade(getHpCoGradeValue(computedHp.coScholastic.sem1, act.key)),
      sem2Grade: cleanGrade(getHpCoGradeValue(computedHp.coScholastic.sem2, act.key)),
      finalGrade: cleanGrade(computedHp.coScholastic.final[act.key]),
    }));

    return {
      isHigherPrimary: true,
      subjects,
      activities,
    };
  }

  // Class 1-5 Marathi or Urdu Medium
  if (
    mediumLower.includes('marathi') ||
    mediumLower.includes('ಮರಾಠಿ') ||
    mediumLower.includes('urdu') ||
    mediumLower.includes('ಉರ್ದು')
  ) {
    const targetMed: 'Marathi' | 'Urdu' =
      mediumLower.includes('urdu') || mediumLower.includes('ಉರ್ದು') ? 'Urdu' : 'Marathi';
    const computedMu = computeMarathiUrduStudentCce(student, targetMed, examMarks || null);

    const activities: PartBActivityRow[] = MARATHI_URDU_CO_ACTIVITIES.map((act) => ({
      key: act.key,
      nameKn: MARATHI_URDU_ACTIVITY_KN[act.key] || act.nameEn,
      nameEn: act.nameEn,
      sem1Grade: cleanGrade(computedMu.coScholastic.sem1[act.key]),
      sem2Grade: cleanGrade(computedMu.coScholastic.sem2[act.key]),
      finalGrade: cleanGrade(computedMu.coScholastic.final[act.key]),
    }));

    return {
      isHigherPrimary: false,
      subjects: [],
      activities,
    };
  }

  // Class 1-5 Kannada / English Medium
  const computedPrimary = computeStudentCceDetails(student, examMarks || null);
  const activities: PartBActivityRow[] = CO_SCHOLASTIC_ACTIVITIES.map((act) => ({
    key: act.key,
    nameKn: act.nameKn,
    nameEn: act.nameEn,
    sem1Grade: cleanGrade(computedPrimary.coScholastic.sem1[act.key]),
    sem2Grade: cleanGrade(computedPrimary.coScholastic.sem2[act.key]),
    finalGrade: cleanGrade(computedPrimary.coScholastic.final[act.key]),
  }));

  return {
    isHigherPrimary: false,
    subjects: [],
    activities,
  };
};
