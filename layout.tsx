import React from "react";
import { Icons } from "./ui";

interface HeaderProps {
  currentView: "home" | "registry";
  onChangeView: (view: "home" | "registry") => void;
  onAddClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView,
  onChangeView,
  onAddClick,
}) => (
  <header className="header">
    <div className="container header-content">
      <div className="logo-area">
        <div style={{ width: 26, height: 26, background: "#a4c5f2" }}></div>
        <span className="logo-text">Портал учебных практик</span>
      </div>
      <nav className="nav-links">
        <button
          className={currentView === "home" ? "active" : ""}
          onClick={() => onChangeView("home")}
        >
          Главная
        </button>
        <button
          className={currentView === "registry" ? "active" : ""}
          onClick={() => onChangeView("registry")}
        >
          Реестр практик
        </button>
      </nav>
      <button className="btn-add" onClick={onAddClick}>
        + Добавить практику
      </button>
    </div>
  </header>
);

export const Footer: React.FC = () => (
  <footer className="footer">
    <div className="container footer-content">
      <div className="footer-col">
        <div className="logo-area">
          <div style={{ width: 26, height: 26, background: "#a4c5f2" }}></div>
          <span>Портал учебных практик</span>
        </div>
        <div style={{ fontSize: "14px", opacity: 0.6, marginTop: "6px" }}>
          информационная система управления <br></br> учебными практиками
          студентов
        </div>
        <div style={{ marginTop: 30, opacity: 0.4, fontSize: "20px" }}>
          © 2025 Портал учебных практик
        </div>
      </div>
      <div className="footer-col">
        <div className="footer-title">Разделы</div>
        <div className="footer-links">
          <a href="#">главная</a>
          <a href="#">реестр практик</a>
        </div>
      </div>
      <div className="footer-col">
        <div className="footer-title">Контакты</div>
        <div className="contact-row">
          <Icons.Mail /> <span>qwerty@mail.ru</span>
        </div>
        <div className="contact-row">
          <Icons.Phone /> <span>+7 (800) 555 35-35</span>
        </div>
      </div>
    </div>
  </footer>
);
