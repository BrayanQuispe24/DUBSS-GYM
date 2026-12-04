// src/features/landing/components/HowItWorks.tsx
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  FileUp,
  HeartPulse,
  ClipboardList,
  CreditCard,
  QrCode,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Compass,
} from 'lucide-react';
import step1Img from '@/assets/steps/step-1-registro.jpg';
import step2Img from '@/assets/steps/step-2-documentos.jpg';
import step3Img from '@/assets/steps/step-3-historial.jpg';
import step4Img from '@/assets/steps/step-4-solicitud.jpg';
import step5Img from '@/assets/steps/step-5-pago.jpg';
import step6Img from '@/assets/steps/step-6-qr.jpg';

interface EnrollmentStep {
  id: number;
  code: string;
  shortTitle: string;
  title: string;
  moduleTag: string;
  description: string;
  checklist: string[];
  image: string;
  imageAlt: string;
  icon: React.FC<{ size?: number }>;
  ctaLabel: string;
  ctaTo: string;
  isInternalRoute?: boolean;
}

const ENROLLMENT_STEPS: EnrollmentStep[] = [
  {
    id: 1,
    code: '01',
    shortTitle: 'Registrarse',
    title: 'Registrarse en el Sistema',
    moduleTag: 'Acceso & Cuenta UAGRM',
    description:
      'Crea tu cuenta personal en la plataforma DUBSS-GYM para acceder a todos los servicios deportivos universitarios.',
    checklist: [
      'Ingresa tus datos personales, carnet de identidad y correo electrónico.',
      'Indica tu categoría (Estudiante UAGRM, Docente, Administrativo o Particular).',
      'Confirma tu acceso e inicia sesión en tu panel de usuario.',
    ],
    image: step1Img,
    imageAlt: 'Ilustración de registro de cuenta en el sistema',
    icon: UserPlus,
    ctaLabel: 'Crear Cuenta Ahora',
    ctaTo: '/register',
    isInternalRoute: true,
  },
  {
    id: 2,
    code: '02',
    shortTitle: 'Subir Documentos',
    title: 'Subir Documentación Digital',
    moduleTag: 'Módulo Documentación Digital',
    description:
      'Carga los respaldos digitales requeridos para que administración valide tu identidad y tu tarifa correspondiente.',
    checklist: [
      'Sube tu Carnet de Identidad vigente en formato imagen o PDF.',
      'Adjunta tu boleta de inscripción o respaldo universitario si aplicas a tarifa UAGRM.',
      'Verifica en tu panel que tus documentos estén correctamente registrados.',
    ],
    image: step2Img,
    imageAlt: 'Ilustración de carga de documentos digitales',
    icon: FileUp,
    ctaLabel: 'Ir a Mi Panel',
    ctaTo: '/login',
    isInternalRoute: true,
  },
  {
    id: 3,
    code: '03',
    shortTitle: 'Historial Médico',
    title: 'Registrar Historial Médico',
    moduleTag: 'Módulo Historial Clínico',
    description:
      'Completa tu ficha clínica y deportiva antes de inscribirte para garantizar un entrenamiento seguro y personalizado.',
    checklist: [
      'Registra tus medidas antropométricas y datos de contacto de emergencia.',
      'Declara antecedentes médicos, lesiones previas o alergias relevantes.',
      'Mantén tu historial actualizado para recomendaciones seguras de entrenamiento.',
    ],
    image: step3Img,
    imageAlt: 'Ilustración de registro de historial médico deportivo',
    icon: HeartPulse,
    ctaLabel: 'Iniciar Sesión',
    ctaTo: '/login',
    isInternalRoute: true,
  },
  {
    id: 4,
    code: '04',
    shortTitle: 'Solicitud',
    title: 'Generar Solicitud de Inscripción',
    moduleTag: 'Módulo Trámites y Pagos',
    description:
      'Selecciona la disciplina de tu preferencia, el horario disponible y el plan de membresía para emitir tu solicitud oficial.',
    checklist: [
      'Elige entre Boxeo, Kick Boxing, Baile, Funcional o Gimnasio de Aparatos.',
      'Selecciona el horario con cupos disponibles y tu plan de suscripción.',
      'Genera tu formulario de solicitud DUBSS para proceder al pago.',
    ],
    image: step4Img,
    imageAlt: 'Ilustración de generación de solicitud de inscripción',
    icon: ClipboardList,
    ctaLabel: 'Ver Disciplinas',
    ctaTo: '#servicios',
  },
  {
    id: 5,
    code: '05',
    shortTitle: 'Realizar Pago',
    title: 'Realizar Pago de Membresía',
    moduleTag: 'Boleta de Pago & Tarifas',
    description:
      'Completa el pago según la tarifa institucional asignada a tu categoría y confirma tu boleta para activar tu inscripción.',
    checklist: [
      'Revisa el monto exacto según tu tarifa (Estudiante, Docente/Admin o Particular).',
      'Realiza el pago y registra tu boleta en el módulo de Trámites y Pagos.',
      'Recepción/Administración valida el comprobante y activa tu boleta de inscripción.',
    ],
    image: step5Img,
    imageAlt: 'Ilustración de confirmación de pago de membresía',
    icon: CreditCard,
    ctaLabel: 'Ver Membresías',
    ctaTo: '#membresias',
  },
  {
    id: 6,
    code: '06',
    shortTitle: 'Presentar QR',
    title: 'Presentar Código QR en Garita',
    moduleTag: 'Control de Accesos QR',
    description:
      'Con tu inscripción activa, genera tu pase QR desde tu panel y preséntalo en recepción para ingresar a entrenar.',
    checklist: [
      'Abre tu boleta de inscripción activa y muestra tu código QR digital.',
      'La recepcionista escanea tu QR para validar vigencia y registrar tu entrada/salida.',
      '¡Listo! Ya puedes entrenar con seguimiento de instructores calificados.',
    ],
    image: step6Img,
    imageAlt: 'Ilustración de escaneo de código QR en recepción del gimnasio',
    icon: QrCode,
    ctaLabel: 'Conoce Recepción',
    ctaTo: '#roles',
  },
];

const HowItWorks: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const currentStep = ENROLLMENT_STEPS[activeIndex];
  const progressPercent = (activeIndex / (ENROLLMENT_STEPS.length - 1)) * 100;
  const completionPercent = Math.round(((activeIndex + 1) / ENROLLMENT_STEPS.length) * 100);
  const CurrentIcon = currentStep.icon;

  const handlePrev = () => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => Math.min(ENROLLMENT_STEPS.length - 1, prev + 1));
  };

  return (
    <section className="section how-it-works-section" id="como-funciona">
      <div className="container">
        <div className="section-header reveal-up text-center mb-5">
          <div className="section-subtitle-guide">
            <span style={{ color: '#F87171', fontWeight: 800, letterSpacing: '0.12em' }}>
              PROCESO SIMPLIFICADO UAGRM
            </span>
          </div>
          <h2 className="section-title-steps">
            Inscribirte y Entrenar Es <span className="highlight-pill-text">Simple</span>
          </h2>
          <p className="section-subtext-steps" style={{ color: '#E2E8F0', marginTop: '0.6rem' }}>
            Recorre el mapa interactivo paso a paso para inscribirte a tu disciplina en la Dirección Universitaria de Bienestar Social (D.U.B.S.).
          </p>
        </div>

        <div className="enrollment-roadmap">
          {/* Meta Header */}
          <div className="roadmap-progress-meta">
            <span className="roadmap-meta-hint">
              <Compass size={15} style={{ color: '#F87171' }} />
              Haz clic en cualquier estación para explorar el proceso
            </span>
            <span className="roadmap-meta-pill">
              Paso {currentStep.code} de 0{ENROLLMENT_STEPS.length} · {completionPercent}%
            </span>
          </div>

          {/* Interactive 6-Node Connected Path */}
          <div className="roadmap-track-wrapper" role="navigation" aria-label="Mapa interactivo de inscripción">
            <div className="roadmap-line-bg" aria-hidden="true">
              <div className="roadmap-line-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="roadmap-nodes">
              {ENROLLMENT_STEPS.map((step, index) => {
                const StepIcon = step.icon;
                const isActive = index === activeIndex;
                const isCompleted = index < activeIndex;

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`roadmap-node ${isActive ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
                  >
                    <span className="roadmap-node-circle">
                      <StepIcon size={22} />
                      <span className="roadmap-node-num">{step.code}</span>
                    </span>
                    <span className="roadmap-node-label">{step.shortTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Step Interactive Stage */}
          <div className="roadmap-stage">
            <div className="roadmap-visual-pane">
              <img
                key={currentStep.id}
                src={currentStep.image}
                alt={currentStep.imageAlt}
                className="roadmap-visual-img"
              />
              <div className="roadmap-visual-overlay" />
              <span className="roadmap-visual-badge">Paso {currentStep.code} / 06</span>
              <span className="roadmap-visual-module">
                <CurrentIcon size={14} />
                {currentStep.moduleTag}
              </span>
            </div>

            <div key={currentStep.id} className="roadmap-info-pane">
              <div>
                <div className="roadmap-info-eyebrow">
                  <CurrentIcon size={15} />
                  Estación {currentStep.code} · Flujo de Inscripción
                </div>
                <h3 className="roadmap-info-title">{currentStep.title}</h3>
                <p className="roadmap-info-desc">{currentStep.description}</p>

                <ul className="roadmap-checklist">
                  {currentStep.checklist.map((item, idx) => (
                    <li key={idx}>
                      <CheckCircle2 size={17} className="roadmap-check-icon" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="roadmap-stage-footer">
                {currentStep.isInternalRoute ? (
                  <Link to={currentStep.ctaTo} className="roadmap-cta-btn">
                    {currentStep.ctaLabel}
                    <ArrowRight size={16} />
                  </Link>
                ) : (
                  <a href={currentStep.ctaTo} className="roadmap-cta-btn">
                    {currentStep.ctaLabel}
                    <ArrowRight size={16} />
                  </a>
                )}

                <div className="roadmap-nav-controls">
                  <button
                    type="button"
                    onClick={handlePrev}
                    disabled={activeIndex === 0}
                    className="roadmap-nav-btn"
                  >
                    <ChevronLeft size={16} />
                    Anterior
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={activeIndex === ENROLLMENT_STEPS.length - 1}
                    className="roadmap-nav-btn"
                  >
                    Siguiente
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
