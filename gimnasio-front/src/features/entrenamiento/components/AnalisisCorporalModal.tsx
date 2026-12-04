import React, { useEffect, useState } from 'react';
import { Camera, Upload, CheckCircle2, Info, X } from 'lucide-react';
import { useAnalizarFotografias, useHistorialAnalisisCorporales } from '../hooks/useEntrenamiento';
import type { AnalisisCorporal } from '../services/entrenamientoService';
import { compressImageForPose } from '@/utils/imageCompression';

interface AnalisisCorporalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAnalisis?: (analisis: AnalisisCorporal) => void;
}

export const AnalisisCorporalModal: React.FC<AnalisisCorporalModalProps> = ({
  isOpen,
  onClose,
  onSelectAnalisis,
}) => {
  const [fotoFrontal, setFotoFrontal] = useState<File | null>(null);
  const [fotoPerfil, setFotoPerfil] = useState<File | null>(null);
  const [fotoEspalda, setFotoEspalda] = useState<File | null>(null);

  const [previewFrontal, setPreviewFrontal] = useState<string | null>(null);
  const [previewPerfil, setPreviewPerfil] = useState<string | null>(null);
  const [previewEspalda, setPreviewEspalda] = useState<string | null>(null);

  const [resultadoActual, setResultadoActual] = useState<AnalisisCorporal | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const analizarMutation = useAnalizarFotografias();
  const { data: historialAnalisis, isLoading: loadingHistorial } = useHistorialAnalisisCorporales();

  useEffect(() => {
    return () => {
      if (previewFrontal) URL.revokeObjectURL(previewFrontal);
    };
  }, [previewFrontal]);

  useEffect(() => {
    return () => {
      if (previewPerfil) URL.revokeObjectURL(previewPerfil);
    };
  }, [previewPerfil]);

  useEffect(() => {
    return () => {
      if (previewEspalda) URL.revokeObjectURL(previewEspalda);
    };
  }, [previewEspalda]);

  if (!isOpen) return null;

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setFile: (file: File | null) => void,
    setPreview: React.Dispatch<React.SetStateAction<string | null>>
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFile(file);
      setPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(file);
      });
    }
  };

  const handleAnalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fotoFrontal || !fotoPerfil || !fotoEspalda) return;

    setIsCompressing(true);
    try {
      const [frontalOpt, perfilOpt, espaldaOpt] = await Promise.all([
        compressImageForPose(fotoFrontal),
        compressImageForPose(fotoPerfil),
        compressImageForPose(fotoEspalda),
      ]);

      const formData = new FormData();
      formData.append('foto_frontal', frontalOpt);
      formData.append('foto_perfil', perfilOpt);
      formData.append('foto_espalda', espaldaOpt);

      setIsCompressing(false);
      const res = await analizarMutation.mutateAsync(formData);
      setResultadoActual(res);
      if (onSelectAnalisis) onSelectAnalisis(res);
    } catch {
      setIsCompressing(false);
      // El toast de error ya es gestionado en onError de useAnalizarFotografias
    }
  };

  const isProcessing = isCompressing || analizarMutation.isPending;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(3px)',
        padding: '1rem',
      }}
    >
      <div
        style={{
          backgroundColor: 'var(--color-surface)',
          borderRadius: '4px',
          border: '1px solid var(--color-border-strong)',
          width: '100%',
          maxWidth: '880px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
          overflow: 'hidden',
        }}
      >
        {/* Header Enterprise */}
        <div
          style={{
            padding: '0.85rem 1.25rem',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: 'var(--color-surface-muted)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                padding: '0.45rem',
                backgroundColor: 'var(--color-primary-soft)',
                color: 'var(--color-primary-text)',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Camera size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Evaluación Postural con MediaPipe Pose
              </h2>
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: '0.15rem 0 0 0' }}>
                Inspección biométrica y alineación anatómica a partir de 3 capturas fotográficas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--color-text-muted)',
              cursor: 'pointer',
              padding: '0.35rem',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
            }}
            title="Cerrar ventana"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          style={{
            padding: '1.25rem',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            flex: 1,
            backgroundColor: 'var(--color-surface)',
          }}
        >
          {/* Warning Banner */}
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: '#FFFBEB',
              border: '1px solid #FDE68A',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.65rem',
              fontSize: '0.78rem',
              color: 'var(--color-warning-text)',
              lineHeight: '1.4',
            }}
          >
            <Info size={18} style={{ color: 'var(--color-warning-text)', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ fontWeight: 700, color: 'var(--color-warning-text)' }}>Aviso técnico y de privacidad:</strong> MediaPipe evalúa únicamente la alineación geométrica de puntos óseos y articulares. No calcula porcentaje graso, peso ni constituye diagnóstico médico clínico.
            </div>
          </div>

          <form onSubmit={handleAnalizar} id="form-analisis-corporal" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
              {/* 1. Vista Frontal */}
              <div
                style={{
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface-muted)',
                  borderRadius: '4px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  1. Vista Frontal
                </span>
                <label
                  style={{
                    width: '100%',
                    height: '190px',
                    border: '1px dashed var(--color-border-strong)',
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  {previewFrontal ? (
                    <img src={previewFrontal} alt="Frontal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', padding: '1rem' }}>
                      <Upload size={26} style={{ color: 'var(--color-text-muted)' }} />
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-primary-text)' }}>Cargar captura frontal</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, setFotoFrontal, setPreviewFrontal)}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {/* 2. Vista Perfil */}
              <div
                style={{
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface-muted)',
                  borderRadius: '4px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  2. Vista Perfil (Sagital)
                </span>
                <label
                  style={{
                    width: '100%',
                    height: '190px',
                    border: '1px dashed var(--color-border-strong)',
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  {previewPerfil ? (
                    <img src={previewPerfil} alt="Perfil" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', padding: '1rem' }}>
                      <Upload size={26} style={{ color: 'var(--color-text-muted)' }} />
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-primary-text)' }}>Cargar captura de perfil</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, setFotoPerfil, setPreviewPerfil)}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>

              {/* 3. Vista Espalda */}
              <div
                style={{
                  border: '1px solid var(--color-border)',
                  backgroundColor: 'var(--color-surface-muted)',
                  borderRadius: '4px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                }}
              >
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                  3. Vista Posterior (Dorsal)
                </span>
                <label
                  style={{
                    width: '100%',
                    height: '190px',
                    border: '1px dashed var(--color-border-strong)',
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: '4px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  {previewEspalda ? (
                    <img src={previewEspalda} alt="Espalda" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem', padding: '1rem' }}>
                      <Upload size={26} style={{ color: 'var(--color-text-muted)' }} />
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-primary-text)' }}>Cargar captura posterior</span>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileChange(e, setFotoEspalda, setPreviewEspalda)}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
            </div>
          </form>

          {/* Resultado Actual */}
          {resultadoActual && (
            <div
              style={{
                border: '1px solid rgba(220, 38, 38, 0.30)',
                backgroundColor: 'var(--color-surface-muted)',
                borderRadius: '4px',
                padding: '1rem 1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--color-primary-text)', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <CheckCircle2 size={18} style={{ color: 'var(--color-success-text)' }} />
                  Resultados del Análisis Geométrico
                </h3>
                <span style={{ padding: '0.2rem 0.6rem', backgroundColor: '#D1FAE5', color: '#065F46', border: '1px solid rgba(22, 163, 74, 0.35)', borderRadius: '2px', fontSize: '0.72rem', fontWeight: 700 }}>
                  Calidad: {resultadoActual.calidad_analisis}
                </span>
              </div>

              {resultadoActual.metricas_calculadas && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem' }}>
                  <div style={{ padding: '0.75rem', backgroundColor: 'var(--color-surface)', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--color-text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>Inclinación Hombros</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {resultadoActual.metricas_calculadas.inclinacion_hombros_grados ?? 0}°
                    </span>
                  </div>
                  <div style={{ padding: '0.75rem', backgroundColor: 'var(--color-surface)', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--color-text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>Inclinación Cadera</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {resultadoActual.metricas_calculadas.inclinacion_cadera_grados ?? 0}°
                    </span>
                  </div>
                  <div style={{ padding: '0.75rem', backgroundColor: 'var(--color-surface)', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--color-text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>Alineación Sagital</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-text-primary)' }}>
                      {resultadoActual.metricas_calculadas.alineacion_sagital_oreja_hombro_cadera ?? 0}°
                    </span>
                  </div>
                  <div style={{ padding: '0.75rem', backgroundColor: 'var(--color-surface)', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                    <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--color-text-muted)', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>Simetría Escapular</span>
                    <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-primary-text)' }}>
                      {resultadoActual.metricas_calculadas.simetria_espalda_score ?? 100} pts
                    </span>
                  </div>
                </div>
              )}

              {resultadoActual.observaciones && (
                <p style={{ fontSize: '0.78rem', color: 'var(--color-text-secondary)', backgroundColor: 'var(--color-surface)', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--color-border)', margin: 0, lineHeight: '1.4' }}>
                  {resultadoActual.observaciones}
                </p>
              )}
            </div>
          )}

          {/* Historial previo */}
          {!loadingHistorial && historialAnalisis && historialAnalisis.length > 0 && (
            <div style={{ paddingTop: '1rem', borderTop: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <h4 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                Historial de Evaluaciones Posturales
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.65rem', maxHeight: '140px', overflowY: 'auto' }}>
                {historialAnalisis.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setResultadoActual(item);
                      if (onSelectAnalisis) onSelectAnalisis(item);
                    }}
                    style={{
                      padding: '0.65rem 0.85rem',
                      borderRadius: '4px',
                      border: resultadoActual?.id === item.id ? '1px solid var(--color-primary)' : '1px solid var(--color-border-strong)',
                      backgroundColor: resultadoActual?.id === item.id ? 'var(--color-primary-soft)' : 'var(--color-surface-muted)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.78rem',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>
                      {new Date(item.fecha_analisis).toLocaleDateString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span style={{ fontWeight: 700, color: 'var(--color-primary-text)', backgroundColor: 'var(--color-surface)', padding: '0.15rem 0.45rem', borderRadius: '2px', border: '1px solid var(--color-border-strong)', fontSize: '0.70rem' }}>
                      {item.calidad_analisis}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Enterprise Actions */}
        <div
          style={{
            padding: '0.75rem 1.25rem',
            borderTop: '1px solid var(--color-border)',
            backgroundColor: 'var(--color-surface-muted)',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '0.65rem',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: '0.45rem 1rem',
              borderRadius: '4px',
              border: '1px solid var(--color-border-strong)',
              backgroundColor: 'var(--color-surface)',
              color: 'var(--color-text-secondary)',
              fontSize: '0.80rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Cerrar
          </button>
          <button
            type="submit"
            form="form-analisis-corporal"
            disabled={!fotoFrontal || !fotoPerfil || !fotoEspalda || isProcessing}
            style={{
              padding: '0.45rem 1.25rem',
              backgroundColor: !fotoFrontal || !fotoPerfil || !fotoEspalda || isProcessing ? '#94A3B8' : 'var(--color-primary)',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '4px',
              fontWeight: 700,
              fontSize: '0.80rem',
              cursor: !fotoFrontal || !fotoPerfil || !fotoEspalda || isProcessing ? 'not-allowed' : 'pointer',
              boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
              transition: 'all 0.15s ease',
            }}
          >
            {isCompressing
              ? 'Optimizando imágenes...'
              : analizarMutation.isPending
                ? 'Procesando con MediaPipe...'
                : 'Procesar Análisis Postural'}
          </button>
        </div>
      </div>
    </div>
  );
};

