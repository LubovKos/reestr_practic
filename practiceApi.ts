// api/practiceApi.ts
import { Practice, PracticeType, FilterState, ApiResponse, ApiPractice } from '../types';

const API_BASE_URL = 'http://localhost:8080';

class PracticeApi {
  private async fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  }

  // Получение топ 3 практик для главной страницы
  async getTop3(): Promise<Practice[]> {
    try {
      const response = await this.fetchApi<ApiResponse<any>>('/GetTop3');
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      console.log('Top 3 practices response:', response);
      // Преобразуем данные из бэкенда в формат фронта
      return response.rows.map(row => ({
        id: row.id,
        student_id: row.id, // В топ 3 нет student_id, используем id практики
        studentName: row.name,
        practiceType: row.practice_type as PracticeType,
        university: '', // Нет в ответе
        faculty: '', // Нет в ответе
        year: new Date().getFullYear().toString(),
        company: row.org, 
        grade: '',
        status: this.mapStatus(row.res),
        startDate: '', // Нет в ответе
        endDate: '', // Нет в ответе
      }));
    } catch (error) {
      console.error('Error fetching top 3 practices:', error);
      throw error;
    }
  }

  // Получение всех практик с фильтрацией
  async getPractices(filters: FilterState): Promise<Practice[]> {
    try {
      const params = new URLSearchParams();
      
      if (filters.year) params.append('ContextYear', filters.year);
      if (filters.status) params.append('ContextStatus', filters.status === 'completed' ? 'true' : 'false');
      if (filters.type) params.append('ContextType', this.mapPracticeTypeToBackend(filters.type));
      if (filters.university) params.append('ContextUni', filters.university);
      if (filters.company) params.append('ContextOrg', filters.company);
      if (filters.faculty) params.append('ContextDepart', filters.faculty);
      if (filters.student_id) params.append('ContextStudentId', filters.student_id);
      
      // Сортировка по дате добавления (по убыванию)
      params.append('SortOrder', 'date,DESC');
      
      const response = await this.fetchApi<ApiResponse<ApiPractice>>(`/GetPractice?${params}`);
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      // Нужно получить названия организаций и руководителей
      // Пока возвращаем базовые данные
      return response.rows.map(practice => ({
        id: practice.id,
        student_id: practice.student_id,
        studentName: practice.student_name,
        practiceType: this.mapPracticeTypeFromBackend(practice.type),
        university: practice.university,
        faculty: practice.department,
        year: new Date(practice.start_date).getFullYear().toString(),
        company: practice.org?.toString() || '-',
        grade: practice.grade?.toString() || '-',
        status: practice.is_completed ? 'completed' : 'pending',
        startDate: practice.start_date,
        endDate: practice.end_date,
        dateAdded: practice.start_date,
        uniSupervisorName: practice.uni_sup_name || '-',
        companySupervisorName: practice.company_sup_name || '-',
        uni_sup_id: practice.uni_sup_id,
        company_sup_id: practice.company_sup_id,
        organization_id: practice.org_id
      }));
    } catch (error) {
      console.error('Error fetching practices:', error);
      throw error;
    }
  }

  // Добавление практики
  async createPractice(practiceData: any): Promise<{ status: string }> {
    try {
      // Преобразуем данные из фронта в формат бэкенда
      const backendData = {
        student_id: practiceData.student_id || this.findStudentIdByName(practiceData.studentName), // Нужна логика поиска
        organization_id: practiceData.organization_id || 'null',
        uni_sup_id: practiceData.uni_sup_id || 'null',
        company_sup_id: practiceData.company_sup_id || 'null',
        practice_type: this.mapPracticeTypeToBackend(practiceData.practiceType),
        start_date: practiceData.startDate,
        end_date: practiceData.endDate,
        grade: practiceData.grade || 'null',
        is_completed: practiceData.status === 'completed' ? 'true' : 'false',
      };
      
      const response = await this.fetchApi<{ status: string; error?: string }>('/PostPractice', {
        method: 'POST',
        body: JSON.stringify(backendData),
      });
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response;
    } catch (error) {
      console.error('Error creating practice:', error);
      throw error;
    }
  }

  // Обновление оценки
  async updateGrade(practiceId: number, grade: string): Promise<{ status: string }> {
    try {
      const response = await this.fetchApi<{ status: string; error?: string }>('/PatchGrade', {
        method: 'PATCH',
        body: JSON.stringify({
          id: practiceId.toString(),
          grade: grade,
        }),
      });
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response;
    } catch (error) {
      console.error('Error updating grade:', error);
      throw error;
    }
  }

  // Завершение практики
  async completePractice(practiceId: number): Promise<{ status: string }> {
    try {
      const response = await this.fetchApi<{ status: string; error?: string }>('/PatchComplete', {
        method: 'PATCH',
        body: JSON.stringify({
          id: practiceId.toString(),
        }),
      });
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      console.log(practiceId);
      return response;
    } catch (error) {
      console.error('Error completing practice:', error);
      throw error;
    }
  }

  // practiceApi.ts

  // Поиск студентов
  // Обновляем возвращаемый тип данных
  async searchStudents(query: string): Promise<Array<{ id: number; name: string; university: string; faculty: string }>> {
    try {
      const response = await this.fetchApi<ApiResponse<{ id: number; name: string; univercity: string; department: string }>>(
        `/GetNameStudent?ContextName=${encodeURIComponent(query)}`
      );
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      // Маппим ответ (обратите внимание: univercity может быть с опечаткой в БД, как у вас в коде)
      return response.rows.map(row => ({
        id: row.id,
        name: row.name,
        university: row.univercity, // маппим из БД в фронт
        faculty: row.department     // маппим из БД в фронт
      }));
    } catch (error) {
      console.error('Error searching students:', error);
      throw error;
    }
  }

  // Поиск университетов
  async searchUniversities(query: string): Promise<Array<{ univercity: string }>> {
    try {
      const response = await this.fetchApi<ApiResponse<{ univercity: string }>>(
        `/GetNameUni?ContextUni=${encodeURIComponent(query)}`
      );
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response.rows;
    } catch (error) {
      console.error('Error searching universities:', error);
      throw error;
    }
  }

  // Поиск факультетов
  async searchFaculties(query: string): Promise<Array<{ department: string }>> {
    try {
      const response = await this.fetchApi<ApiResponse<{ department: string }>>(
        `/GetNameDep?ContextDep=${encodeURIComponent(query)}`
      );
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response.rows;
    } catch (error) {
      console.error('Error searching faculties:', error);
      throw error;
    }
  }

  // Поиск руководителей
  async searchSupervisors(query: string): Promise<Array<{ id: number; name: string }>> {
    try {
      const response = await this.fetchApi<ApiResponse<{ id: number; name: string }>>(
        `/GetNameSup?ContextSup=${encodeURIComponent(query)}`
      );
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response.rows;
    } catch (error) {
      console.error('Error searching supervisors:', error);
      throw error;
    }
  }

  async searchOrganizations(query: string): Promise<Array<{ id: number; name: string }>> {
    try {
      const response = await this.fetchApi<ApiResponse<{ id: number; name: string }>>(
        `/GetNameOrg?ContextOrg=${encodeURIComponent(query)}`
      );
      
      if (response.status === 'error') {
        throw new Error(response.error || 'Unknown error');
      }
      
      return response.rows;
    } catch (error) {
      console.error('Error searching organizations:', error);
      throw error;
    }
  }

  // Вспомогательные методы преобразования
  private mapStatus(res: string): PracticeStatus {
    switch (res) {
      case 'done':
      case 'completed':
        return 'completed';
      case 'prepare':
      case 'in_progress':
      default:
        return 'pending';
    }
  }

  private mapPracticeTypeToBackend(type: string): string {
    switch (type) {
      case 'industrial': return 'industrial';
      case 'educational': return 'educational';
      case 'postgraduate': return 'postgraduate';
      default: return 'industrial';
    }
  }

  private mapPracticeTypeFromBackend(type: string): PracticeType {
    switch (type) {
      case 'industrial': return 'industrial';
      case 'educational': return 'educational';
      case 'postgraduate': return 'postgraduate';
      default: return 'industrial' as PracticeType;
    }
  }

  private findStudentIdByName(name: string): string {
    // TODO: Реализовать поиск ID студента по имени
    // Можно использовать searchStudents и брать первый результат
    return 'null';
  }
}

export const practiceApi = new PracticeApi();