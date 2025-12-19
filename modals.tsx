import React, { useState, useEffect } from "react";
import { Practice, PracticeStatus, FilterState } from "../types";
import { Icons } from "./ui";

// --- ИНТЕРФЕЙСЫ ---

interface AddEditModalProps {
  isOpen: boolean;
  initialData: Practice | null;
  onClose: () => void;
  onSubmit: (data: Omit<Practice, "id" | "dateAdded">) => void;
  api?: {
    searchStudents: (query: string) => Promise<Array<{ id: number; name: string }>>;
    searchUniversities: (query: string) => Promise<Array<{ univercity: string }>>;
    searchFaculties: (query: string) => Promise<Array<{ department: string }>>;
    searchSupervisors?: (query: string) => Promise<Array<{ id: number; name: string }>>;
    searchOrganizations?: (query: string) => Promise<Array<{ id: number; name: string }>>;
  };
}

export interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: FilterState) => void;
  initialFilters: FilterState;
  api?: {
    searchUniversities: (query: string) => Promise<Array<{ univercity: string }>>;
    searchFaculties: (query: string) => Promise<Array<{ department: string }>>;
  };
}

// --- КОНСТАНТЫ ---

const emptyForm = {
  studentName: "",
  student_id: 0,
  practiceType: "industrial" as Practice["practiceType"],
  university: "",
  faculty: "",
  year: new Date().getFullYear().toString(),
  status: "pending" as PracticeStatus,
  startDate: "",
  endDate: "",
  supervisor: "",
  company: "",
  organization_id: undefined as number | undefined,
  grade: "",
  uni_sup_id: undefined as number | undefined,
  company_sup_id: undefined as number | undefined,
};

const practiceTypeOptions = [
  { value: "industrial", label: "Производственная" },
  { value: "educational", label: "Учебная" },
  { value: "postgraduate", label: "Преддипломная" },
];

// --- КОМПОНЕНТ 1: МОДАЛКА ДОБАВЛЕНИЯ / РЕДАКТИРОВАНИЯ ---

// modals.tsx

export const AddEditPracticeModal: React.FC<AddEditModalProps> = ({
  isOpen,
  initialData,
  onClose,
  onSubmit,
  api,
}) => {
  // Инициализация формы
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  
  // Определяем режим редактирования
  const isEditMode = !!initialData;
  const isCompleted = initialData?.status === 'completed';

  // Автодополнение (состояния)
  const [studentSuggestions, setStudentSuggestions] = useState<Array<{ id: number; name: string }>>([]);
  const [universitySuggestions, setUniversitySuggestions] = useState<Array<{ univercity: string }>>([]);
  const [facultySuggestions, setFacultySuggestions] = useState<Array<{ department: string }>>([]);
  const [orgSuggestions, setOrgSuggestions] = useState<Array<{ id: number; name: string }>>([]);
  
  // Два разных списка подсказок для двух руководителей
  const [uniSupSuggestions, setUniSupSuggestions] = useState<Array<{ id: number; name: string }>>([]);
  const [companySupSuggestions, setCompanySupSuggestions] = useState<Array<{ id: number; name: string }>>([]);

  const [searchTimers, setSearchTimers] = useState<Record<string, NodeJS.Timeout>>({});

  // Заполнение данными при открытии
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          studentName: initialData.studentName,
          student_id: initialData.student_id || 0,
          practiceType: initialData.practiceType,
          university: initialData.university,
          faculty: initialData.faculty,
          year: initialData.year,
          status: initialData.status,
          startDate: initialData.startDate,
          endDate: initialData.endDate,
          
          // Разделяем руководителей
          supervisor: initialData.uniSupervisorName || "", // Используем поле supervisor как временное хранилище или добавь uniSupervisorName в emptyForm
          company: initialData.company || "",
          organization_id: initialData.organization_id,
          grade: initialData.grade ? initialData.grade.toString() : "",
          
          uni_sup_id: initialData.uni_sup_id,
          company_sup_id: initialData.company_sup_id,
          
          // Дополнительные поля для отображения в форме (нужно добавить их в emptyForm или использовать как есть)
          uniSupervisorName: initialData.uniSupervisorName || "",
          companySupervisorName: initialData.companySupervisorName || "",
        } as any);
      } else {
        setFormData({
          ...emptyForm,
          year: new Date().getFullYear().toString(),
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        } as any);
      }
      // Очистка подсказок
      setStudentSuggestions([]);
      setUniversitySuggestions([]);
      setFacultySuggestions([]);
      setUniSupSuggestions([]);
      setCompanySupSuggestions([]);
    }
  }, [isOpen, initialData]);

  // Универсальная функция поиска
  const searchWithDebounce = async (
    type: string,
    query: string,
    searchFn?: (query: string) => Promise<any>,
    setSuggestions?: React.Dispatch<React.SetStateAction<any[]>>
  ) => {
    if (!searchFn || !setSuggestions || query.length < 2) return;

    if (searchTimers[type]) clearTimeout(searchTimers[type]);

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const results = await searchFn(query);
        setSuggestions(results || []);
      } catch (err) {
        console.error(`Error searching ${type}:`, err);
      } finally {
        setLoading(false);
      }
    }, 300);

    setSearchTimers(prev => ({ ...prev, [type]: timer }));
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));

    // Запускаем поиск только если это НЕ редактирование (или если поле разрешено менять)
    if (!isEditMode) {
      if (field === 'studentName') searchWithDebounce('student', value, api?.searchStudents, setStudentSuggestions);
      if (field === 'university') searchWithDebounce('university', value, api?.searchUniversities, setUniversitySuggestions);
      if (field === 'faculty') searchWithDebounce('faculty', value, api?.searchFaculties, setFacultySuggestions);
      if (field === 'company') searchWithDebounce('company', value, api?.searchOrganizations, setOrgSuggestions);
      
      // Поиск руководителей
      if (field === 'uniSupervisorName' && api?.searchSupervisors) {
        searchWithDebounce('uniSup', value, api.searchSupervisors, setUniSupSuggestions);
      }
      if (field === 'companySupervisorName' && api?.searchSupervisors) {
        searchWithDebounce('compSup', value, api.searchSupervisors, setCompanySupSuggestions);
      }
    }
  };

  const handleSelectSuggestion = (type: string, item: any) => {
    switch (type) {
      case 'student':
        setFormData(prev => ({ 
          ...prev, 
          studentName: item.name, 
          student_id: item.id,
          // АВТОЗАПОЛНЕНИЕ:
          university: item.university || "", // Подставляем ВУЗ студента
          faculty: item.faculty || ""        // Подставляем Факультет
        }));
        setStudentSuggestions([]);
        break;
      case 'university':
        setFormData(prev => ({ ...prev, university: item.univercity }));
        setUniversitySuggestions([]);
        break;
      case 'faculty':
        setFormData(prev => ({ ...prev, faculty: item.department }));
        setFacultySuggestions([]);
        break;
      case 'company':
        setFormData(prev => ({ ...prev, company: item.name, organization_id: item.id }));
        setOrgSuggestions([]);
        break;
      case 'uniSup':
        setFormData(prev => ({ ...prev, uniSupervisorName: item.name, uni_sup_id: item.id }));
        setUniSupSuggestions([]);
        break;
      case 'compSup':
        setFormData(prev => ({ ...prev, companySupervisorName: item.name, company_sup_id: item.id }));
        setCompanySupSuggestions([]);
        break;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Логика валидации организации
    // Если практика учебная или преддипломная, и организация пустая -> шлем null
    const isOrgOptional = formData.practiceType === 'educational' || formData.practiceType === 'postgraduate';
    let orgIdToSend = formData.organization_id;

    if (isOrgOptional && !formData.company) {
      orgIdToSend = undefined; // Или 'null' строка, зависит от того, как ApiPractice обрабатывает
    } else if (!isOrgOptional && !formData.company) {
      alert("Для производственной практики организация обязательна!");
      return;
    }
    
    // Валидация руководителей при создании
    if (!isEditMode) {
       if (!formData.uni_sup_id) {
           alert("Выберите руководителя от университета из списка!");
           return;
       }
       // Руководитель от организации обязателен, если есть организация
       if (formData.company && !formData.company_sup_id) {
            alert("Выберите руководителя от организации из списка!");
            return;
       }
    }

    const submitData = {
      ...formData,
      organization_id: orgIdToSend,
      // Если организации нет, то и руководителя от организации может не быть (или он null)
      company_sup_id: orgIdToSend ? formData.company_sup_id : (formData.company_sup_id || 0), 
    };

    onSubmit(submitData);
    onClose();
  };
  
  // Очистка таймеров
  useEffect(() => {
     return () => Object.values(searchTimers).forEach(t => clearTimeout(t));
  }, []);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-window" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px' }}>
        <button className="close-icon" onClick={onClose}><Icons.Close /></button>
        <div className="modal-header">
          <h2>
            {!isEditMode 
              ? "Добавить новую практику" 
              : isCompleted 
                ? "Просмотр практики" 
                : "Редактировать практику"
            }
          </h2>
          <p>
            {!isEditMode
              ? "Заполните информацию о практике"
              : isCompleted
                ? "Практика завершена. Редактирование недоступно."
                : "Измените статус или оценку. Остальные поля доступны только для чтения."
            }
          </p>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div className="modal-body form-grid">
            {/* Студент (Только чтение при редактировании) */}
            <div className="form-group full" style={{ position: 'relative' }}>
              <label className="form-label">ФИО студента*</label>
              <input
                type="text"
                value={formData.studentName}
                onChange={e => handleChange("studentName", e.target.value)}
                required
                disabled={isEditMode} // БЛОКИРОВКА
                placeholder="Начните вводить ФИО студента..."
                className={isEditMode ? "read-only-input" : ""}
              />
              {!isEditMode && studentSuggestions.length > 0 && (
                <div className="suggestions-dropdown">
                  {studentSuggestions.map(s => (
                    <div key={s.id} className="suggestion-item" onClick={() => handleSelectSuggestion('student', s)}>
                      {s.name}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ВУЗ и Факультет */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Учебное заведение*</label>
              <input
                 type="text"
                 value={formData.university}
                 onChange={e => handleChange("university", e.target.value)}
                 required
                 disabled={isEditMode}
              />
              {!isEditMode && universitySuggestions.length > 0 && (
                 <div className="suggestions-dropdown">
                   {universitySuggestions.map((u, i) => (
                     <div key={i} className="suggestion-item" onClick={() => handleSelectSuggestion('university', u)}>{u.univercity}</div>
                   ))}
                 </div>
              )}
            </div>
            
             <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Факультет*</label>
              <input
                 type="text"
                 value={formData.faculty}
                 onChange={e => handleChange("faculty", e.target.value)}
                 required
                 disabled={isEditMode}
              />
              {!isEditMode && facultySuggestions.length > 0 && (
                 <div className="suggestions-dropdown">
                   {facultySuggestions.map((f, i) => (
                     <div key={i} className="suggestion-item" onClick={() => handleSelectSuggestion('faculty', f)}>{f.department}</div>
                   ))}
                 </div>
              )}
            </div>

            {/* Вид практики */}
            <div className="form-group">
              <label className="form-label">Вид практики*</label>
              <select
                value={formData.practiceType}
                onChange={(e) => handleChange("practiceType", e.target.value)}
                disabled={isEditMode}
              >
                <option value="industrial">Производственная</option>
                <option value="educational">Учебная</option>
                <option value="postgraduate">Преддипломная</option>
              </select>
            </div>

            {/* Организация (Может быть пустой для учебной) */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Организация</label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => handleChange("company", e.target.value)}
                disabled={isEditMode}
                placeholder={isEditMode ? "" : "Введите название..."}
              />
               {!isEditMode && orgSuggestions.length > 0 && (
                 <div className="suggestions-dropdown">
                   {orgSuggestions.map((o) => (
                     <div key={o.id} className="suggestion-item" onClick={() => handleSelectSuggestion('company', o)}>{o.name}</div>
                   ))}
                 </div>
              )}
            </div>

            {/* Руководитель от Университета */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Руководитель от ВУЗа*</label>
              <input
                type="text"
                value={(formData as any).uniSupervisorName || ""} 
                onChange={(e) => handleChange("uniSupervisorName", e.target.value)}
                required
                disabled={isEditMode}
                placeholder="ФИО преподавателя..."
              />
              {!isEditMode && uniSupSuggestions.length > 0 && (
                 <div className="suggestions-dropdown">
                   {uniSupSuggestions.map((s) => (
                     <div key={s.id} className="suggestion-item" onClick={() => handleSelectSuggestion('uniSup', s)}>{s.name}</div>
                   ))}
                 </div>
              )}
            </div>

            {/* Руководитель от Организации */}
            <div className="form-group" style={{ position: 'relative' }}>
              <label className="form-label">Руководитель от Компании</label>
              <input
                type="text"
                value={(formData as any).companySupervisorName || ""}
                onChange={(e) => handleChange("companySupervisorName", e.target.value)}
                disabled={isEditMode}
                placeholder="ФИО сотрудника..."
              />
              {!isEditMode && companySupSuggestions.length > 0 && (
                 <div className="suggestions-dropdown">
                   {companySupSuggestions.map((s) => (
                     <div key={s.id} className="suggestion-item" onClick={() => handleSelectSuggestion('compSup', s)}>{s.name}</div>
                   ))}
                 </div>
              )}
            </div>

            {/* ДАТЫ (Read only in edit) */}
            <div className="form-group">
              <label className="form-label">Дата начала</label>
              <input type="date" value={formData.startDate} onChange={e => handleChange("startDate", e.target.value)} disabled={isEditMode} required />
            </div>
            <div className="form-group">
              <label className="form-label">Дата окончания</label>
              <input type="date" value={formData.endDate} onChange={e => handleChange("endDate", e.target.value)} disabled={isEditMode} required />
            </div>

            {/* --- РЕДАКТИРУЕМЫЕ ПОЛЯ --- */}
            
            {/* Статус */}
            <div className="form-group">
              <label className="form-label">Статус</label>
              <select
                value={formData.status}
                onChange={(e) => handleChange("status", e.target.value)}
                // Блокируем, если практика уже была завершена ранее
                disabled={isCompleted} 
              >
                <option value="pending">Планируется / В процессе</option>
                <option value="completed">Завершена</option>
              </select>
            </div>

            {/* Оценка */}
            <div className="form-group">
              <label className="form-label">Оценка</label>
              <input
                type="text"
                value={formData.grade}
                onChange={(e) => handleChange("grade", e.target.value)}
                placeholder="5"
                // Блокируем, если практика уже завершена
                disabled={isCompleted}
                className={isCompleted ? "read-only-input" : ""}
              />
            </div>
          </div>

          <div className="modal-footer">
            {/* Если завершена - показываем только кнопку Закрыть */}
            {isCompleted ? (
              <button type="button" className="btn-secondary" onClick={onClose}>
                Закрыть
              </button>
            ) : (
              /* Иначе показываем стандартные кнопки */
              <>
                <button type="button" className="btn-secondary" onClick={onClose}>
                  Отмена
                </button>
                <button type="submit" className="btn-primary">
                  {isEditMode ? "Сохранить изменения" : "Добавить практику"}
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

// --- КОМПОНЕНТ 2: МОДАЛКА ФИЛЬТРАЦИИ ---

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  onApply,
  initialFilters,
  api,
}) => {
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [universitySuggestions, setUniversitySuggestions] = useState<Array<{ univercity: string }>>([]);
  const [facultySuggestions, setFacultySuggestions] = useState<Array<{ department: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFilters(initialFilters);
    }
  }, [isOpen, initialFilters]);

  if (!isOpen) return null;

  const handleSearchUniversity = async (query: string) => {
    if (!api || query.length < 2) {
      setUniversitySuggestions([]);
      return;
    }
    
    try {
      setLoading(true);
      const results = await api.searchUniversities(query);
      setUniversitySuggestions(results || []);
    } catch (err) {
      console.error('Error searching universities:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchFaculty = async (query: string) => {
    if (!api || query.length < 2) {
      setFacultySuggestions([]);
      return;
    }
    
    try {
      setLoading(true);
      const results = await api.searchFaculties(query);
      setFacultySuggestions(results || []);
    } catch (err) {
      console.error('Error searching faculties:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    onApply(filters);
    onClose();
  };

  const handleReset = () => {
    setFilters({
      year: "",
      status: "",
      type: "",
      university: "",
      faculty: "",
      studentName: "",
      company: ""
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '700px' }}>
        <div className="modal-header">
          <h2>Расширенная фильтрация</h2>
          <p>Настройте параметры для точного поиска</p>
        </div>
        <div className="modal-body">
          {/* Временные параметры */}
          <div className="filter-section-title">Временные параметры</div>
          <div className="form-grid">
            <div className="form-group">
              <label>Год практики</label>
              <select
                value={filters.year}
                onChange={(e) =>
                  setFilters({ ...filters, year: e.target.value })
                }
              >
                <option value="">Все годы</option>
                <option value="2023">2023</option>
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>
            </div>
            <div className="form-group">
              <label>Статус</label>
              <select
                value={filters.status}
                onChange={(e) =>
                  setFilters({ ...filters, status: e.target.value })
                }
              >
                <option value="">Все статусы</option>
                <option value="pending">Планируется</option>
                <option value="completed">Завершена</option>
              </select>
            </div>
            <div className="form-group">
              <label>Вид практики</label>
              <select
                value={filters.type}
                onChange={(e) =>
                  setFilters({ ...filters, type: e.target.value })
                }
              >
                <option value="">Все виды</option>
                <option value="industrial">Производственная</option>
                <option value="educational">Учебная</option>
                <option value="postgraduate">Преддипломная</option>
              </select>
            </div>
          </div>

          {/* Образовательные программы */}
          <div className="filter-section-title">Образовательные программы</div>
          <div className="form-grid">
            <div className="form-group" style={{ position: 'relative' }}>
              <label>Учебное заведение</label>
              <input
                type="text"
                value={filters.university}
                onChange={(e) => {
                  setFilters({ ...filters, university: e.target.value });
                  handleSearchUniversity(e.target.value);
                }}
                placeholder="Начните вводить название..."
              />
              {universitySuggestions.length > 0 && (
                <div className="suggestions-dropdown">
                  {universitySuggestions.map((uni, index) => (
                    <div
                      key={index}
                      className="suggestion-item"
                      onClick={() => {
                        setFilters({ ...filters, university: uni.univercity });
                        setUniversitySuggestions([]);
                      }}
                    >
                      {uni.univercity}
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="form-group" style={{ position: 'relative' }}>
              <label>Факультет</label>
              <input
                type="text"
                value={filters.faculty}
                onChange={(e) => {
                  setFilters({ ...filters, faculty: e.target.value });
                  handleSearchFaculty(e.target.value);
                }}
                placeholder="Начните вводить название..."
              />
              {facultySuggestions.length > 0 && (
                <div className="suggestions-dropdown">
                  {facultySuggestions.map((faculty, index) => (
                    <div
                      key={index}
                      className="suggestion-item"
                      onClick={() => {
                        setFilters({ ...filters, faculty: faculty.department });
                        setFacultySuggestions([]);
                      }}
                    >
                      {faculty.department}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-group full">
            <label>Организация</label>
            <input
              type="text"
              placeholder="Введите организацию..."
              value={filters.company || ""}
              onChange={(e) =>
                setFilters({ ...filters, company: e.target.value })
              }
            />
          </div>

          {/* Поиск по студенту */}
          <div className="filter-section-title">Поиск по студенту</div>
          <div className="form-group full">
            <label>ФИО студента</label>
            <input
              type="text"
              placeholder="Введите имя..."
              value={filters.studentName}
              onChange={(e) =>
                setFilters({ ...filters, studentName: e.target.value })
              }
            />
          </div>
          
          {/* Кнопка сброса */}
          <div style={{ marginTop: '20px', background: '#f9f9f9', borderRadius: '6px' }}>
            <button
              type="button"
              onClick={handleReset}
              style={{
                background: 'transparent',
                border: '1px solid #ddd',
                padding: '8px 16px',
                borderRadius: '10px',
                cursor: 'pointer',
                color: '#666',
                fontSize: '14px'
              }}
            >
              Сбросить все фильтры
            </button>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>
            Отмена
          </button>
          <button className="btn-primary" onClick={handleApply}>
            Применить фильтры
          </button>
        </div>
      </div>
    </div>
  );
};