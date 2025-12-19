// // Оставляем только два статуса
// export type PracticeStatus = "completed" | "pending";
// export type PracticeType = "industrial" | "educational" | "pre-diploma";

// export interface Practice {
//   id: number;
//   studentName: string;
//   practiceType: string;
//   university: string;
//   faculty: string;
//   year: string;
//   company: string;     // Организация
//   grade: string;       // Новое поле: Оценка
//   status: PracticeStatus;
//   startDate: string;
//   endDate: string;
//   supervisor?: string;
//   dateAdded: string;
// }

// export interface FilterState {
//   year: string;
//   status: string;
//   type: string;
//   university: string;
//   faculty: string;
//   studentName: string;
// }

// types.ts
export type PracticeStatus = "completed" | "pending";
export type PracticeType = "postgraduate" | "educational" | "industrial";

export interface Practice {
  id: number;
  student_id: number;          // id студента из БД
  studentName: string;         // name из БД
  practiceType: PracticeType;  // type из БД
  university: string;          // univercity из БД (опечатка в названии)
  faculty: string;            // department из БД
  year: string;               // вычисляем из start_date
  company: string;            // organization_name (нужен join)
  grade: number | string;     // grade из БД (может быть числом или null)
  status: PracticeStatus;     // is_completed из БД (true/false)
  startDate: string;
  endDate: string;
  supervisor?: string;        // ФИО руководителя (нужен join)
  organization_id?: number;
  uni_sup_id?: number;
  uniSupervisorName?: string;
  companySupervisorName?: string;
  company_sup_id?: number;
  dateAdded?: string;         // нет в БД, используем startDate
}

export interface FilterState {
  year: string;
  status: string;
  type: string;
  university: string;
  faculty: string;
  studentName: string;
  company: string;
  student_id?: string;
}

// Интерфейсы для API ответов
export interface ApiResponse<T> {
  status: "success" | "error";
  error?: string;
  count_rows: number;
  rows: T[];
}

export interface ApiPractice {
  id: number;
  student_id: number;
  student_name: string;
  university: string;
  department: string;
  type: PracticeType;
  is_completed: boolean;
  org?: string;
  grade: number | null;
  start_date: string;
  end_date: string;
  uni_sup_name?: string;
  company_sup_name?: string;
  uni_sup_id?: number;
  company_sup_id?: number;
  org_id?: number;
}