// src/features/tramites/components/BoletaInscripcionModal.tsx
import React, { useState } from 'react';
import { FaPrint, FaXmark, FaCheckDouble, FaDownload, FaQrcode } from 'react-icons/fa6';
import { PDFDownloadLink, pdf } from '@react-pdf/renderer';
import BoletaInscripcionPDFDocument from './BoletaInscripcionPDFDocument';
import CodigoQRInscripcionModal from './CodigoQRInscripcionModal';

interface BoletaInscripcionModalProps {
  isOpen: boolean;
  inscripcion: any | null;
  onClose: () => void;
}

const BoletaInscripcionModal: React.FC<BoletaInscripcionModalProps> = ({ isOpen, inscripcion, onClose }) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  if (!isOpen || !inscripcion) return null;

  const user = inscripcion?.usuario || {};
  const formatTime = (t?: string) => (t ? String(t).slice(0, 5) : '');
  const horaInicioStr = formatTime(inscripcion?.hora_inicio);
  const horaSalidaStr = formatTime(inscripcion?.hora_salida);
  const horarioText = horaInicioStr && horaSalidaStr ? `${horaInicioStr} - ${horaSalidaStr}` : 'Horario Asignado';

  const fechaEmision = inscripcion?.fecha_inscripcion || inscripcion?.created_at
    ? new Date(inscripcion?.fecha_inscripcion || inscripcion?.created_at).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : new Date().toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const fechaIni = inscripcion?.fecha_inicio
    ? new Date(inscripcion.fecha_inicio).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : 'Desde Emisión';

  const fechaFin = inscripcion?.fecha_fin
    ? new Date(inscripcion.fecha_fin).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '30 Días';

  const pdfDoc = <BoletaInscripcionPDFDocument inscripcion={inscripcion} />;
  const fileName = `Boleta_Inscripcion_${inscripcion?.numero_boleta || 'UAGRM'}.pdf`;

  const handlePrintPDF = async () => {
    try {
      setIsGeneratingPdf(true);
      const blob = await pdf(pdfDoc).toBlob();
      const url = URL.createObjectURL(blob);
      const printWindow = window.open(url, '_blank');
      if (printWindow) {
        printWindow.focus();
      }
    } catch (err) {
      console.error('Error al generar PDF de Boleta de Inscripción:', err);
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const docBorder = '1px solid var(--color-border-strong)';

  return (
    <>
      <div className="modal-print-overlay" style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(11, 11, 13, 0.78)', backdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999, padding: '1rem'
      }}>
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            .modal-print-overlay {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              height: auto !important;
              background: none !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            .inscripcion-printable-document, .inscripcion-printable-document * {
              visibility: visible !important;
              color: #000000 !important;
              border-color: #000000 !important;
            }
            .inscripcion-printable-document {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              padding: 0 !important;
              margin: 0 !important;
              background: #FFFFFF !important;
              box-shadow: none !important;
              border: none !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>

        <div style={{
          backgroundColor: 'var(--color-surface)', borderRadius: '4px', width: '100%', maxWidth: '840px',
          maxHeight: '94vh', display: 'flex', flexDirection: 'column',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.35)',
          border: '1px solid var(--color-border-strong)', overflow: 'hidden'
        }}>
          {/* ENTERPRISE CONTROL BAR */}
          <div className="no-print" style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem',
            padding: '0.85rem 1.25rem', backgroundColor: 'var(--color-surface-muted)',
            borderBottom: '1px solid var(--color-border)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
              <div style={{
                width: '34px', height: '34px', borderRadius: '4px',
                backgroundColor: 'var(--color-primary-soft)', border: '1px solid var(--color-border)',
                color: 'var(--color-primary-text)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1rem', flexShrink: 0
              }}>
                <FaCheckDouble />
              </div>
              <div>
                <h3 style={{
                  fontSize: '0.9rem', fontWeight: 800, margin: 0,
                  color: 'var(--color-text-primary)', textTransform: 'uppercase', letterSpacing: '0.03em'
                }}>
                  Boleta Oficial de Inscripción UAGRM
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                  Nº: <strong style={{ color: 'var(--color-primary-text)' }}>{inscripcion?.numero_boleta || 'INS-2026'}</strong> • Gimnasio D.U.B.S.S.
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setIsQRModalOpen(true)}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '4px',
                  backgroundColor: 'var(--color-surface)', color: 'var(--color-text-primary)',
                  border: '1px solid var(--color-border-strong)',
                  fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap'
                }}
                title="Ver e Imprimir Pase Digital de Ingreso QR"
              >
                <FaQrcode size={12} style={{ color: 'var(--color-primary-text)' }} /> Código QR
              </button>

              <PDFDownloadLink
                document={pdfDoc}
                fileName={fileName}
                style={{ textDecoration: 'none' }}
              >
                {({ loading }) => (
                  <button
                    type="button"
                    disabled={loading}
                    style={{
                      padding: '0.45rem 0.85rem', borderRadius: '4px',
                      backgroundColor: 'var(--color-primary)', color: '#FFFFFF',
                      border: '1px solid var(--color-primary-hover)',
                      fontWeight: 700, fontSize: '0.78rem', cursor: loading ? 'wait' : 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap',
                      opacity: loading ? 0.7 : 1
                    }}
                    title="Descargar Boleta de Inscripción en PDF"
                  >
                    <FaDownload size={12} /> {loading ? 'Generando...' : 'Descargar PDF'}
                  </button>
                )}
              </PDFDownloadLink>

              <button
                type="button"
                onClick={handlePrintPDF}
                disabled={isGeneratingPdf}
                style={{
                  padding: '0.45rem 0.85rem', borderRadius: '4px',
                  backgroundColor: 'var(--color-surface)', color: 'var(--color-text-primary)',
                  border: '1px solid var(--color-border-strong)',
                  fontWeight: 700, fontSize: '0.78rem', cursor: isGeneratingPdf ? 'wait' : 'pointer',
                  display: 'inline-flex', alignItems: 'center', gap: '0.4rem', whiteSpace: 'nowrap',
                  opacity: isGeneratingPdf ? 0.7 : 1
                }}
                title="Abrir o Imprimir PDF en pestaña independiente"
              >
                <FaPrint size={12} /> {isGeneratingPdf ? 'Abriendo...' : 'Imprimir Boleta'}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar modal"
                style={{
                  padding: '0.45rem 0.55rem', borderRadius: '4px',
                  backgroundColor: 'var(--color-surface)', color: 'var(--color-text-muted)',
                  border: '1px solid var(--color-border)', cursor: 'pointer',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem'
                }}
              >
                <FaXmark />
              </button>
            </div>
          </div>

          {/* PRINTABLE DOCUMENT */}
          <div style={{ overflowY: 'auto', padding: '1.25rem', flex: 1, backgroundColor: 'var(--color-background)' }}>
            <div className="inscripcion-printable-document" style={{
              backgroundColor: 'var(--color-surface)', padding: '1.75rem', border: '1px solid var(--color-border-strong)', borderRadius: '4px',
              fontFamily: "'Segoe UI', Arial, sans-serif", color: 'var(--color-text-primary)', fontSize: '12px', lineHeight: '1.5'
            }}>
              {/* HEADER INSTITUCIONAL */}
              <table style={{ width: '100%', borderCollapse: 'collapse', border: docBorder, marginBottom: '1.25rem' }}>
                <tbody>
                  <tr>
                    <td style={{ width: '22%', borderRight: docBorder, padding: '8px', textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ fontWeight: 900, fontSize: '12px', color: 'var(--color-primary-text)', textTransform: 'uppercase', lineHeight: '1.2' }}>
                        <span style={{ fontSize: '14px', display: 'block', color: 'var(--color-text-primary)' }}>D.U.B.S.S.</span>
                        U.A.G.R.M.
                      </div>
                    </td>
                    <td style={{ width: '56%', borderRight: docBorder, padding: '8px', textAlign: 'center', verticalAlign: 'middle', backgroundColor: 'var(--color-surface-muted)' }}>
                      <div style={{ fontWeight: 800, fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-text-secondary)' }}>UNIVERSIDAD AUTÓNOMA GABRIEL RENÉ MORENO</div>
                      <div style={{ fontWeight: 900, fontSize: '13px', textTransform: 'uppercase', marginTop: '3px', color: 'var(--color-primary-text)', letterSpacing: '0.5px' }}>
                        BOLETA OFICIAL DE INSCRIPCIÓN Y REGISTRO DE ACCESO
                      </div>
                    </td>
                    <td style={{ width: '22%', padding: '0', verticalAlign: 'top' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
                        <tbody>
                          <tr style={{ borderBottom: docBorder }}>
                            <td style={{ padding: '4px 6px', fontWeight: 800, color: 'var(--color-text-primary)' }}>DUBSS-INS-01</td>
                          </tr>
                          <tr style={{ borderBottom: docBorder }}>
                            <td style={{ padding: '4px 6px', color: 'var(--color-text-secondary)' }}>Fecha: <strong style={{ color: 'var(--color-text-primary)' }}>{fechaEmision}</strong></td>
                          </tr>
                          <tr>
                            <td style={{ padding: '4px 6px', color: 'var(--color-text-secondary)' }}>Estado: <strong style={{ color: 'var(--color-success-text)' }}>{String(inscripcion?.estado || 'activo').toUpperCase()}</strong></td>
                          </tr>
                        </tbody>
                      </table>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* SECCIÓN 1: DATOS DE LA BOLETA */}
              <div style={{ border: docBorder, marginBottom: '1.15rem', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{
                  backgroundColor: 'var(--color-surface-muted)', color: 'var(--color-text-primary)',
                  padding: '5px 8px', fontWeight: 800, fontSize: '11px', textAlign: 'center',
                  borderBottom: docBorder, letterSpacing: '0.03em'
                }}>
                  1. IDENTIFICACIÓN DE LA BOLETA DE INSCRIPCIÓN
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: docBorder }}>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>Nº BOLETA DE INSCRIPCIÓN:</strong> <span style={{ color: 'var(--color-primary-text)', fontWeight: 800 }}>{inscripcion?.numero_boleta || 'INS-2026-XXXX'}</span>
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>FECHA DE EMISIÓN:</strong> <span>{fechaEmision}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>ESTADO MEMBRESÍA:</strong> <span style={{ fontWeight: 800, color: 'var(--color-success-text)' }}>{String(inscripcion?.estado || 'activo').toUpperCase()}</span>
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>MONTO ABONADO:</strong> <span style={{ fontWeight: 800, color: 'var(--color-primary-text)' }}>Bs. {Number(inscripcion?.monto || 150).toFixed(2)}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SECCIÓN 2: DATOS DEL SOCIO */}
              <div style={{ border: docBorder, marginBottom: '1.15rem', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{
                  backgroundColor: 'var(--color-surface-muted)', color: 'var(--color-text-primary)',
                  padding: '5px 8px', fontWeight: 800, fontSize: '11px', textAlign: 'center',
                  borderBottom: docBorder, letterSpacing: '0.03em'
                }}>
                  2. DATOS DEL SOCIO UNIVERSITARIO HABILITADO
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: docBorder }}>
                      <td colSpan={2} style={{ padding: '6px 10px' }}>
                        <strong>SOCIO INSCRITO:</strong> {user?.nombre || user?.name} {user?.apellido}
                      </td>
                    </tr>
                    <tr style={{ borderBottom: docBorder }}>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>C.I. / DOCUMENTO:</strong> {user?.ci || 'Sin C.I.'}
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>REGISTRO UNIVERSITARIO:</strong> {user?.registro_universitario || user?.codigo || 'S/N'}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>CORREO ELECTRÓNICO:</strong> {user?.email || 'Sin Correo'}
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>CELULAR / CONTACTO:</strong> {user?.celular || 'Sin Celular'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SECCIÓN 3: DETALLE DE MEMBRESÍA */}
              <div style={{ border: docBorder, marginBottom: '1.15rem', borderRadius: '2px', overflow: 'hidden' }}>
                <div style={{
                  backgroundColor: 'var(--color-surface-muted)', color: 'var(--color-text-primary)',
                  padding: '5px 8px', fontWeight: 800, fontSize: '11px', textAlign: 'center',
                  borderBottom: docBorder, letterSpacing: '0.03em'
                }}>
                  3. DETALLE DE LA MEMBRESÍA Y DERECHO DE ACCESO
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <tbody>
                    <tr style={{ borderBottom: docBorder }}>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>DISCIPLINA:</strong> {inscripcion?.disciplina || 'Gimnasio Musculación'}
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>HORARIO AUTORIZADO:</strong> <span style={{ fontWeight: 800, color: 'var(--color-primary-text)' }}>{horarioText}</span>
                      </td>
                    </tr>
                    <tr>
                      <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                        <strong>FECHA INICIO VIGENCIA:</strong> {fechaIni}
                      </td>
                      <td style={{ width: '50%', padding: '6px 10px' }}>
                        <strong>FECHA VENCIMIENTO:</strong> <span style={{ fontWeight: 800, color: 'var(--color-danger-text)' }}>{fechaFin}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* CAJA VIGENCIA DESTACADA */}
              <div style={{
                margin: '1.15rem 0', padding: '1rem', borderRadius: '4px', backgroundColor: 'var(--color-success-bg)',
                border: '1px solid var(--color-success)', textAlign: 'center'
              }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-success-text)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  PERIODO DE ACCESO VIGENTE HABILITADO
                </div>
                <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--color-success-text)', margin: '4px 0' }}>
                  {fechaIni} &nbsp; AL &nbsp; {fechaFin}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--color-success-text)', fontWeight: 700 }}>
                  Turno de Asistencia Autorizado: {horarioText}
                </div>
              </div>

              {/* INSTRUCCIONES */}
              <div style={{
                padding: '0.9rem 1rem', backgroundColor: 'var(--color-surface-muted)', borderRadius: '4px', border: '1px solid var(--color-border)',
                fontSize: '11px', lineHeight: '1.55'
              }}>
                <div style={{ fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  NORMATIVA Y DERECHOS DEL SOCIO INSCRITO:
                </div>
                <ol style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--color-text-secondary)' }}>
                  <li>Esta Boleta Oficial de Inscripción acredita el derecho de ingreso al Gimnasio Universitario UAGRM durante el rango de fechas indicado.</li>
                  <li>El ingreso al área de máquinas está estrictamente restringido al horario y turno autorizado en esta boleta.</li>
                  <li>Es obligatorio el uso de ropa deportiva adecuada, zapatillas deportivas limpias y toalla de mano en las instalaciones.</li>
                  <li>Presentar esta boleta digital o impresa en la recepción del gimnasio al ingresar para el registro de entrada.</li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>

      <CodigoQRInscripcionModal
        isOpen={isQRModalOpen}
        inscripcionId={inscripcion?.id || null}
        inscripcionFallback={inscripcion}
        onClose={() => setIsQRModalOpen(false)}
      />
    </>
  );
};

export default BoletaInscripcionModal;
