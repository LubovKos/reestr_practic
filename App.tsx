import React, { useState, useMemo, useEffect } from "react";
import "./styles.css";
import { Practice, FilterState } from "./types";
import { practiceApi } from "./api/practiceApi";
import { Header, Footer } from "./components/layout";
import { StatusBadge, Icons } from "./components/ui";
import { AddEditPracticeModal, FilterModal } from "./components/modals";

// 1. Главная страница
const MainView: React.FC<{ practices: Practice[] }> = ({ practices }) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  return (
    <>
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <h1 style={{ fontSize: isMobile ? "28px" : "40px", fontWeight: 700, color: "#004d33", marginBottom: "10px", padding: "0 10px" }}>
          Единая система управления практиками
        </h1>
        <p style={{ fontSize: isMobile ? "16px" : "22px", color: "#555", maxWidth: "1500px", margin: "0 auto", padding: "0 15px" }}>
          Официальный реестр мест прохождения учебных и производственных практик для студентов и партнеров университета
        </p>
      </div>
      <div className="white-panel">
        <h2>Последние добавленные практики</h2>
        {practices.slice(0, 3).map((p) => (
          <div key={p.id} className="practice-row-main">
            <div>
              <h3 style={{ marginBottom: 15, fontWeight: 400, fontSize: isMobile ? "20px" : "24px" }}>
                {p.studentName}
              </h3>
              <div style={{ color: "#7f8c8d", fontWeight: 400, fontSize: isMobile ? "18px" : "20px" }}>
                {p.company}
              </div>
            </div>
            <StatusBadge status={p.status} />
          </div>
        ))}
      </div>
    </>
  );
};

// 2. Страница Реестра
interface RegistryProps {
  practices: Practice[];
  onOpenFilter: () => void;
  onEdit: (practice: Practice) => void;
}

const RegistryView: React.FC<RegistryProps> = ({ practices, onOpenFilter, onEdit }) => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  const gridHeaders = [
    "Студент", "Вуз", "Факультет", "Вид практики", 
    "Организация", "Статус", "Оценка", "Даты", ""
  ];

  // Функция для преобразования типа практики в читаемый формат
  const getPracticeTypeLabel = (practiceType: Practice["practiceType"]): string => {
    switch (practiceType) {
      case "educational":
        return "Учебная";
      case "postgraduate":
        return "Преддипломная";
      case "industrial":
        return "Производственная";
      default:
        return "Производственная";
    }
  };

  return (
    <div className="registry-container">
      <div className="registry-header">
        <div className="registry-title">
          <h1>Список практик</h1>
          <div className="registry-subtitle">Найдено записей: {practices.length}</div>
        </div>
        <button className="btn-filter" onClick={onOpenFilter}>
          <Icons.Filter /> <span className="filter-text">Фильтрация</span>
        </button>
      </div>

      <div className="registry-table">
        <div className="registry-grid grid-header">
          {gridHeaders.map((header, index) => (
            <div key={index}>{header}</div>
          ))}
        </div>

        {practices.length > 0 ? (
          practices.map((p) => (
            <div key={p.id} className="registry-grid grid-row">
              <div className="col-student" data-label={isMobile ? "Студент:" : undefined}>{p.studentName}</div>
              <div data-label={isMobile ? "Вуз:" : undefined}>{p.university}</div>
              <div data-label={isMobile ? "Факультет:" : undefined}>{p.faculty}</div>
              <div data-label={isMobile ? "Вид практики:" : undefined}>{getPracticeTypeLabel(p.practiceType)}</div>
              
              <div data-label={isMobile ? "Организация:" : undefined}>{p.company}</div>
              
              <div data-label={isMobile ? "Статус:" : undefined}><StatusBadge status={p.status} /></div>
              
              <div data-label={isMobile ? "Оценка:" : undefined}>{p.grade || "-"}</div>
              
              <div data-label={isMobile ? "Даты:" : undefined}>
                <div style={{ fontSize: "0.85rem" }}>{p.startDate} -<br />{p.endDate}</div>
              </div>
              
              <div style={{ textAlign: "center" }} data-label={isMobile ? "Действия:" : undefined}>
                <button className="action-btn" onClick={() => onEdit(p)}>
                  <Icons.Edit />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div style={{ padding: 40, textAlign: "center", color: "#888", gridColumn: "1 / -1" }}>
            По вашим фильтрам ничего не найдено
          </div>
        )}
      </div>
    </div>
  );
};

// --- MAIN APP ---

export default function App() {
  const [currentView, setCurrentView] = useState<"home" | "registry">("home");
  const [practicesList, setPracticesList] = useState<Practice[]>([]);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isFilterOpen, setFilterOpen] = useState(false);
  const [editingPractice, setEditingPractice] = useState<Practice | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    year: "", status: "", type: "", university: "", faculty: "", studentName: "", company: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Загрузка данных при изменении view или фильтров
  useEffect(() => {
    loadPractices();
  }, [currentView, filters]);

  const loadPractices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (currentView === "home") {
        // Для главной страницы - топ 3 практики
        const top3 = await practiceApi.getTop3();
        setPracticesList(top3);
      } else {
        // Для реестра - все практики с фильтрами
        const allPractices = await practiceApi.getPractices(filters);
        setPracticesList(allPractices);
      }
    } catch (err) {
      setError("Ошибка загрузки данных");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPractices = useMemo(() => {
    if (currentView === "home") {
      return practicesList.slice(0, 3);
    }
    
    // Дополнительная фильтрация на клиенте (если нужно)
    return practicesList.filter((p) => {
      const matchYear = !filters.year || p.year === filters.year;
      const matchStatus = !filters.status || p.status === filters.status;
      const matchType = !filters.type || p.practiceType === filters.type;
      const matchUni = !filters.university || p.university.includes(filters.university);
      const matchFaculty = !filters.faculty || p.faculty.includes(filters.faculty);
      const matchName = !filters.studentName || p.studentName.toLowerCase().includes(filters.studentName.toLowerCase());
      return matchYear && matchStatus && matchType && matchUni && matchFaculty && matchName;
    });
  }, [practicesList, filters, currentView]);

  const handleOpenAdd = () => { 
    setEditingPractice(null); 
    setModalOpen(true); 
  };
  
  const handleOpenEdit = (practice: Practice) => { 
    setEditingPractice(practice); 
    setModalOpen(true); 
  };

  const handleSavePractice = async (data: Omit<Practice, "id" | "dateAdded">) => {
    try {
      if (editingPractice) {
        // Обновление практики
        if (data.grade !== editingPractice.grade) {
          await practiceApi.updateGrade(editingPractice.id, data.grade.toString());
        }
        if (data.status === 'completed' && editingPractice.status !== 'completed') {
           await practiceApi.completePractice(editingPractice.id);
        }
        // Обновляем локальное состояние
        setPracticesList((prev) => 
          prev.map((p) => p.id === editingPractice.id ? { ...p, ...data } : p)
        );
      } else {
        // Добавление новой практики
        const result = await practiceApi.createPractice(data);
        if (result.status === 'success') {
          // Перезагружаем данные
          await loadPractices();
        }
      }
    } catch (err) {
      alert('Ошибка сохранения данных');
      console.error(err);
    }
  };

  return (
    <div className="app-wrapper">
      <Header currentView={currentView} onChangeView={setCurrentView} onAddClick={handleOpenAdd} />
      <div className="page-body">
        <main className="main-content container">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}>Загрузка...</div>
          ) : error ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#d32f2f' }}>
              {error}
            </div>
          ) : currentView === "home" ? (
            <MainView practices={filteredPractices} />
          ) : (
            <RegistryView 
              practices={filteredPractices} 
              onOpenFilter={() => setFilterOpen(true)} 
              onEdit={handleOpenEdit}
              // Убираем onComplete, так как его нет в интерфейсе RegistryProps
            />
          )}
        </main>
      </div>
      <Footer />
      <AddEditPracticeModal 
        isOpen={isModalOpen} 
        initialData={editingPractice} 
        onClose={() => setModalOpen(false)} 
        onSubmit={handleSavePractice} 
        api={{
          searchStudents: practiceApi.searchStudents.bind(practiceApi),
          searchUniversities: practiceApi.searchUniversities.bind(practiceApi),
          searchFaculties: practiceApi.searchFaculties.bind(practiceApi),
          // Добавляем эту строку:
          searchSupervisors: practiceApi.searchSupervisors.bind(practiceApi),
          searchOrganizations: practiceApi.searchOrganizations.bind(practiceApi),
        }}
      />
      <FilterModal 
        isOpen={isFilterOpen} 
        onClose={() => setFilterOpen(false)} 
        initialFilters={filters} 
        onApply={setFilters} 
        api={{
          searchUniversities: practiceApi.searchUniversities.bind(practiceApi),
          searchFaculties: practiceApi.searchFaculties.bind(practiceApi),
        }}
      />
    </div>
  );
}