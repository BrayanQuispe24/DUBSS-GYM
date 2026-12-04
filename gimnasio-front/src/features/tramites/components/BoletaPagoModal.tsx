// src/features/tramites/components/BoletaPagoModal.tsx
import React, { useState } from 'react';
import { FaPrint, FaXmark, FaDownload, FaReceipt } from 'react-icons/fa6';
import { PDFDownloadLink, pdf } from '@react-pdf/renderer';
import BoletaPagoPDFDocument from './BoletaPagoPDFDocument';

interface BoletaPagoModalProps {
  isOpen: boolean;
  pago: any | null;
  onClose: () => void;
}

const numeroALetrasEntero = (num: number): string => {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Cero';
  const unidades = ['', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve'];
  const especiales: Record<number, string> = {
    10: 'Diez', 11: 'Once', 12: 'Doce', 13: 'Trece', 14: 'Catorce', 15: 'Quince',
    16: 'Dieciséis', 17: 'Diecisiete', 18: 'Dieciocho', 19: 'Diecinueve', 20: 'Veinte',
  };
  const decenas = ['', '', 'Veinti', 'Treinta', 'Cuarenta', 'Cincuenta', 'Sesenta', 'Setenta', 'Ochenta', 'Noventa'];
  const centenas = ['', 'Ciento', 'Doscientos', 'Trescientos', 'Cuatrocientos', 'Quinientos', 'Seiscientos', 'Setecientos', 'Ochocientos', 'Novecientos'];

  const convertirMenor1000 = (val: number): string => {
    if (val === 0) return '';
    if (val === 100) return 'Cien';
    if (val < 10) return unidades[val];
    if (val <= 20) return especiales[val];
    if (val < 30) return `Veinti${unidades[val - 20].toLowerCase()}`;
    if (val < 100) {
      const d = Math.floor(val / 10);
      const u = val % 10;
      return u === 0 ? decenas[d] : `${decenas[d]} y ${unidades[u]}`;
    }
    const c = Math.floor(val / 100);
    const resto = val % 100;
    return resto === 0 ? centenas[c] : `${centenas[c]} ${convertirMenor1000(resto)}`;
  };

  if (n < 1000) return convertirMenor1000(n);
  const miles = Math.floor(n / 1000);
  const resto = n % 1000;
  const milesStr = miles === 1 ? 'Mil' : `${convertirMenor1000(miles)} Mil`;
  return resto === 0 ? milesStr : `${milesStr} ${convertirMenor1000(resto)}`;
};

const formatMontoLiteral = (monto: number): string => {
  const entero = Math.floor(monto);
  const centavos = Math.round((monto - entero) * 100);
  const centavosStr = String(centavos).padStart(2, '0');
  return `${numeroALetrasEntero(entero)} ${centavosStr}/100 Bolivianos`;
};

const BoletaPagoModal: React.FC<BoletaPagoModalProps> = ({ isOpen, pago, onClose }) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  if (!isOpen || !pago) return null;

  const sol = pago?.formulario_solicitud || {};
  const user = sol?.usuario || pago?.usuario || {};
  const disc = sol?.disciplina || {};
  const dh = sol?.disciplina_horario || sol?.disciplinaHorario;
  const h = dh?.horario;

  const montoNumero = Number(pago?.monto ?? 150);
  const montoFormateado = Number.isFinite(montoNumero) ? montoNumero.toFixed(2) : '150.00';
  const montoLiteral = formatMontoLiteral(Number.isFinite(montoNumero) ? montoNumero : 150);

  const formatTime = (t?: string) => (t ? String(t).slice(0, 5) : '');
  const horarioStr = h
    ? `${h.dia_semana ? h.dia_semana + ': ' : ''}${formatTime(h.hora_inicio || h.inicio)} - ${formatTime(h.hora_fin || h.fin)}`
    : 'Horario Asignado';

  const fechaRegistro = pago?.fecha_pago || pago?.created_at
    ? new Date(pago?.fecha_pago || pago?.created_at).toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : new Date().toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const pdfDoc = <BoletaPagoPDFDocument pago={pago} />;
  const fileName = `Boleta_Pago_${pago?.numero_boleta || 'UAGRM'}.pdf`;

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
      console.error('Error al generar PDF de Boleta de Pago, usando ventana de impresión nativa:', err);
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const docBorder = '1px solid var(--color-border-strong)';

  return (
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
          .boleta-printable-document, .boleta-printable-document * {
            visibility: visible !important;
            color: #000000 !important;
            border-color: #000000 !important;
          }
          .boleta-printable-document {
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
        backgroundColor: 'var(--color-surface)', borderRadius: '4px', width: '100%', maxWidth: '820px',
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
              <FaReceipt />
            </div>
            <div>
              <h3 style={{
                fontSize: '0.9rem', fontWeight: 800, margin: 0,
                color: 'var(--color-text-primary)', textTransform: 'uppercase', letterSpacing: '0.03em'
              }}>
                Boleta de Pago & Orden de Depósito UAGRM
              </h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
                Nº: <strong style={{ color: 'var(--color-primary-text)' }}>{pago?.numero_boleta || 'PAG-2026'}</strong> • Caja Campus UAGRM
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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
                  title="Descargar Boleta de Pago en PDF"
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
          <div className="boleta-printable-document" style={{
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
                      BOLETA DE PAGO Y ORDEN DE DEPÓSITO - CAJA CAMPUS
                    </div>
                  </td>
                  <td style={{ width: '22%', padding: '0', verticalAlign: 'top' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10px' }}>
                      <tbody>
                        <tr style={{ borderBottom: docBorder }}>
                          <td style={{ padding: '4px 6px', fontWeight: 800, color: 'var(--color-text-primary)' }}>DUBSS-PAG-01</td>
                        </tr>
                        <tr style={{ borderBottom: docBorder }}>
                          <td style={{ padding: '4px 6px', color: 'var(--color-text-secondary)' }}>Fecha: <strong style={{ color: 'var(--color-text-primary)' }}>{fechaRegistro}</strong></td>
                        </tr>
                        <tr>
                          <td style={{ padding: '4px 6px', color: 'var(--color-text-secondary)' }}>Versión: <strong style={{ color: 'var(--color-text-primary)' }}>1.0</strong></td>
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
                1. DATOS DE IDENTIFICACIÓN DE LA BOLETA DE PAGO
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: docBorder }}>
                    <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                      <strong>Nº BOLETA DE PAGO:</strong> <span style={{ color: 'var(--color-primary-text)', fontWeight: 800 }}>{pago?.numero_boleta || 'PAG-2026-XXXX'}</span>
                    </td>
                    <td style={{ width: '50%', padding: '6px 10px' }}>
                      <strong>Nº FORMULARIO SOLICITUD:</strong> <span>{sol?.numero_formulario || 'SOL-XXXX'}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                      <strong>MÉTODO / DESTINO PAGO:</strong> <span>{pago?.metodo_pago || 'Caja Campus UAGRM'}</span>
                    </td>
                    <td style={{ width: '50%', padding: '6px 10px' }}>
                      <strong>ESTADO ACTUAL:</strong>{' '}
                      <span style={{
                        fontWeight: 800,
                        color: String(pago?.estado).toLowerCase() === 'completado'
                          ? 'var(--color-success-text)'
                          : 'var(--color-warning-text)'
                      }}>
                        {String(pago?.estado || 'pendiente').toUpperCase()}
                      </span>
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
                2. DATOS DEL POSTULANTE / SOCIO DEL GIMNASIO
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  <tr style={{ borderBottom: docBorder }}>
                    <td colSpan={2} style={{ padding: '6px 10px' }}>
                      <strong>POSTULANTE:</strong> {user?.nombre || user?.name} {user?.apellido}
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
                  <tr style={{ borderBottom: docBorder }}>
                    <td colSpan={2} style={{ padding: '6px 10px' }}>
                      <strong>CORREO ELECTRÓNICO:</strong> {user?.email || 'Sin Correo'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ width: '50%', borderRight: docBorder, padding: '6px 10px' }}>
                      <strong>DISCIPLINA:</strong> {disc?.nombre || 'Gimnasio Musculación'}
                    </td>
                    <td style={{ width: '50%', padding: '6px 10px' }}>
                      <strong>TURNO / HORARIO:</strong> {horarioStr}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* CAJA MONTO TOTAL */}
            <div style={{
              margin: '1.15rem 0', padding: '1rem', borderRadius: '4px', backgroundColor: 'var(--color-primary-soft)',
              border: '1px solid var(--color-primary)', textAlign: 'center'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--color-primary-text)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                MONTO TOTAL A CANCELAR EN CAJA CAMPUS UAGRM
              </div>
              <div style={{ fontSize: '24px', fontWeight: 900, color: 'var(--color-primary-text)', margin: '4px 0' }}>
                Bs. {montoFormateado}
              </div>
              <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                ({montoLiteral})
              </div>
            </div>

            {/* INSTRUCCIONES */}
            <div style={{
              padding: '0.9rem 1rem', backgroundColor: 'var(--color-surface-muted)', borderRadius: '4px', border: '1px solid var(--color-border)',
              fontSize: '11px', lineHeight: '1.55'
            }}>
              <div style={{ fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                INSTRUCCIONES PARA EL SOCIO Y CAJA CAMPUS UAGRM:
              </div>
              <ol style={{ margin: 0, paddingLeft: '1.25rem', color: 'var(--color-text-secondary)' }}>
                <li>Imprimir esta Boleta de Pago u Orden de Depósito y apersonarse por las ventanillas de <strong style={{ color: 'var(--color-text-primary)' }}>Caja Campus UAGRM</strong>.</li>
                <li>Cancelar el importe de <strong style={{ color: 'var(--color-text-primary)' }}>Bs. {montoFormateado}</strong> exigiendo la entrega de su comprobante oficial de pago timbrado por la universidad.</li>
                <li>Presentar el comprobante físico sellado en la Administración del Gimnasio Universitario para la emisión de su <strong style={{ color: 'var(--color-text-primary)' }}>Boleta de Inscripción</strong> oficial y la habilitación de acceso.</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoletaPagoModal;
