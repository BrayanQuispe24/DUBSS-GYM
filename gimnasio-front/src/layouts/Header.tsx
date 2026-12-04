// src/layouts/Header.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useLogout } from '@/features/auth/hooks/useAuth';
import { ShieldCheck, UserCheck, Users, Dumbbell, LogIn, UserPlus, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useUIStore } from '@/store/uiStore';

const Header: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  const { mutate: logout } = useLogout();
  const { isUserMenuOpen, toggleUserMenu } = useUIStore();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="header classgo-pill-header" id="header">
      <div className="pill-header-wrapper">
        {/* Brand Logo DUBS UAGRM */}
        <Link to="/" className="logo" style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', textDecoration: 'none' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="logo-text" style={{ color: '#ffffff', fontSize: '1.35rem', fontWeight: 800, lineHeight: 1 }}>
              FITGO <span style={{ color: '#EF4444' }}>UAGRM</span>
            </span>
            <span className="header-brand-subtitle" style={{ fontSize: '0.68rem', color: '#A1A1AA', fontWeight: 600, letterSpacing: '0.05em' }}>
              D.U.B.S. Bienestar Social
            </span>
          </div>
        </Link>

        {/* Nav Links */}
        <nav className="pill-nav-links">
          <a href="#servicios">Servicios & Clases</a>
          <a href="#membresias">Membresías UAGRM</a>
          <a href="#roles">Módulos del Sistema</a>
          <a href="#mapa-envivo">Sede D.U.B.S.</a>
        </nav>

        {/* Right Topbar Actions (Access & Register) */}
        <div className="pill-header-actions" style={{ gap: '0.65rem' }}>
          {isAuthenticated ? (
            <>
              <Link
                to="/dashboard"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.5rem 1rem',
                  borderRadius: '999px',
                  background: 'var(--color-primary)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  boxShadow: '0 4px 14px rgba(153, 0, 0, 0.4)',
                }}
              >
                <LayoutDashboard size={16} />
                <span>Mi Panel ({user?.name ? user.name.split(' ')[0] : 'Socio'})</span>
              </Link>

              <button
                onClick={() => logout()}
                className="header-logout-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.45rem 0.85rem',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
                title="Cerrar Sesión"
              >
                <LogOut size={15} />
                <span>Salir</span>
              </button>
            </>
          ) : (
            <>
              {/* Login Button (Unified for all roles) */}
              <Link
                to="/login"
                className="btn-pill-login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  textDecoration: 'none',
                }}
                title="Iniciar Sesión (Cualquier Rol)"
              >
                <LogIn size={16} />
                <span>Iniciar Sesión</span>
              </Link>

              {/* Public Client Registration Button */}
              <Link
                to="/register"
                className="header-register-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.48rem 1rem',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.12)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
                title="Registro Público de Cliente (Estudiantes/Docentes)"
              >
                <UserPlus size={16} style={{ color: '#EF4444' }} />
                <span>Registrarse</span>
              </Link>
            </>
          )}

          {/* Quick Role Access Menu Dropdown */}
          <div className="user-menu-dropdown-wrapper">
            <div
              className="user-avatar-circle-btn"
              id="user-menu-trigger"
              title="Acceso por Rol de Usuario"
              onClick={toggleUserMenu}
            >
              <Users size={18} />
            </div>

            <div className={`user-menu-popover ${isUserMenuOpen ? 'show' : ''}`} id="user-menu-popover">
              <div style={{ fontSize: '0.72rem', color: '#F87171', fontWeight: 800, textTransform: 'uppercase', padding: '0.3rem 0.6rem' }}>
                Acceso Rápido por Rol:
              </div>
              <a
                href="#login"
                className="popover-item highlight"
                onClick={(e) => {
                  e.preventDefault();
                  toggleUserMenu();
                  navigate('/login');
                }}
              >
                <ShieldCheck size={16} /> Administrador
              </a>
              <a
                href="#login"
                className="popover-item"
                onClick={(e) => {
                  e.preventDefault();
                  toggleUserMenu();
                  navigate('/login');
                }}
              >
                <UserCheck size={16} /> Recepcionista (Torniquetes)
              </a>
              <a
                href="#login"
                className="popover-item"
                onClick={(e) => {
                  e.preventDefault();
                  toggleUserMenu();
                  navigate('/login');
                }}
              >
                <Dumbbell size={16} /> Instructor (Rutinas)
              </a>
              <div className="popover-divider"></div>
              <a
                href="#register"
                className="popover-item"
                onClick={(e) => {
                  e.preventDefault();
                  toggleUserMenu();
                  navigate('/register');
                }}
              >
                <Users size={16} /> Registrar Cliente UAGRM
              </a>
            </div>
          </div>
          {/* Mobile Hamburger Toggle (<= 1024px) */}
          <button
            type="button"
            className="mobile-menu-toggle-btn"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label={isMobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {isMobileMenuOpen && (
        <div className="mobile-nav-drawer">
          <nav className="mobile-nav-links">
            <a href="#servicios" onClick={closeMobileMenu}>Servicios & Clases</a>
            <a href="#como-funciona" onClick={closeMobileMenu}>Cómo Inscribirse</a>
            <a href="#membresias" onClick={closeMobileMenu}>Membresías UAGRM</a>
            <a href="#roles" onClick={closeMobileMenu}>Módulos del Sistema</a>
            <a href="#mapa-envivo" onClick={closeMobileMenu}>Sede D.U.B.S.</a>
          </nav>

          <div className="mobile-nav-actions">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="mobile-nav-cta primary" onClick={closeMobileMenu}>
                  <LayoutDashboard size={16} />
                  <span>Mi Panel ({user?.name ? user.name.split(' ')[0] : 'Socio'})</span>
                </Link>
                <button
                  type="button"
                  className="mobile-nav-cta secondary"
                  onClick={() => {
                    closeMobileMenu();
                    logout();
                  }}
                >
                  <LogOut size={16} />
                  <span>Cerrar Sesión</span>
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="mobile-nav-cta primary" onClick={closeMobileMenu}>
                  <LogIn size={16} />
                  <span>Iniciar Sesión</span>
                </Link>
                <Link to="/register" className="mobile-nav-cta secondary" onClick={closeMobileMenu}>
                  <UserPlus size={16} style={{ color: '#F87171' }} />
                  <span>Registrarse</span>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
