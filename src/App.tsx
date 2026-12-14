import { useMemo, useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import MoneyInput from './components/MoneyInput';
import { expenseFields, type ExpenseKey, type TripFormData } from './types';
import { formatCOP } from './utils/currency';

const emptyExpenses = Object.fromEntries(expenseFields.map(({ key }) => [key, 0])) as Record<ExpenseKey, number>;
const today = new Date();
const localDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
function generateFileName(date: string, company: string): string {
  const formattedDate = date
    ? date.split("-").reverse().join("-")
    : "sin-fecha";

  const formattedCompany = company
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim()
    .replace(/[<>:"/\|?*]/g, "")
    .replace(/\s+/g, " ");

  const safeCompany = formattedCompany || "sin-empresa";

  return `${formattedDate} GASTOS ${safeCompany}`;
}

export default function App() {
  const [data, setData] = useState<TripFormData>({
    date: localDate, transportCompany: '', origin: '', destination: '', placas: '', No_manifiesto: '', realAdvance: 0, notes: '', expenses: { ...emptyExpenses },
  });
  const documentRef = useRef<HTMLElement>(null);
  const totalExpenses = useMemo(() => Object.values(data.expenses).reduce((sum, value) => sum + value, 0), [data.expenses]);

  const update = <K extends keyof TripFormData,>(field: K, value: TripFormData[K]) => setData(previous => ({ ...previous, [field]: value }));
  const updateExpense = (key: ExpenseKey, value: number) => setData(previous => ({ ...previous, expenses: { ...previous.expenses, [key]: value } }));

  const downloadImage = async () => {
    const paper = documentRef.current;
    if (!paper) return;

    paper.classList.add('export-mode');

    try {
      const canvas = await html2canvas(paper, {
        scale: 3,
        backgroundColor: '#fffdf8',
        useCORS: true,
        width: 720,
        windowWidth: 800,
      });

      const link = document.createElement('a');
      const fileName = generateFileName(data.date, data.transportCompany);
      link.download = `${fileName}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } finally {
      paper.classList.remove('export-mode');
    }

    // if (!documentRef.current) return;
    // const canvas = await html2canvas(documentRef.current, { scale: 2, backgroundColor: '#fffdf8' });
    // const link = document.createElement('a');
    // const fileName = generateFileName(data.date, data.transportCompany);
    // link.download = `${fileName}.png`;
    // link.href = canvas.toDataURL('image/png');
    // link.click();
  };

  const downloadPDF = async () => {
  const paper = documentRef.current;

  if (!paper) return;

  // Activa el diseño de escritorio para la descarga.
  paper.classList.add('export-mode');

  try {
    // Captura el documento manteniendo las dos columnas.
    const canvas = await html2canvas(paper, {
      scale: 3,
      backgroundColor: '#fffdf8',
      useCORS: true,
      width: 720,
      windowWidth: 800,
    });

    // Convierte la captura en imagen.
    const image = canvas.toDataURL('image/png');

    // Configuración del PDF.
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Dimensiones de la página.
    const margin = 10;

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const availableWidth = pageWidth - margin * 2;
    const availableHeight = pageHeight - margin * 2;

    // Conserva las proporciones originales.
    const aspectRatio = canvas.width / canvas.height;

    let imageWidth = availableWidth;
    let imageHeight = imageWidth / aspectRatio;

    // Ajusta el documento si supera la altura disponible.
    if (imageHeight > availableHeight) {
      imageHeight = availableHeight;
      imageWidth = imageHeight * aspectRatio;
    }

    // Centra la imagen en la página.
    const x = (pageWidth - imageWidth) / 2;
    const y = margin;

    // Inserta la imagen en el PDF.
    pdf.addImage(
      image,
      'PNG',
      x,
      y,
      imageWidth,
      imageHeight,
      undefined,
      'FAST'
    );

    // Descarga con el nombre personalizado.
    const fileName = generateFileName(data.date, data.transportCompany);
    pdf.save(`${fileName}.pdf`);

  } catch (error) {
    console.error('Error al generar el PDF:', error);
    alert('No fue posible generar el PDF. Intenta nuevamente.');

  } finally {
    // Restaura la vista previa original.
    paper.classList.remove('export-mode');
  }

    // if (!documentRef.current) return;

    // const canvas = await html2canvas(documentRef.current, {
    //   scale: 3,
    //   backgroundColor: "#fffdf8",
    //   useCORS: true,
    // });

    // const image = canvas.toDataURL("image/png");

    // const pdf = new jsPDF({
    //   orientation: "portrait",
    //   unit: "mm",
    //   format: "a4",
    // });

    // const margin = 10;
    // const pageWidth = pdf.internal.pageSize.getWidth();
    // const pageHeight = pdf.internal.pageSize.getHeight();

    // const availableWidth = pageWidth - margin * 2;
    // const availableHeight = pageHeight - margin * 2;

    // // Conservamos la proporción original del documento.
    // const aspectRatio = canvas.width / canvas.height;

    // let imageWidth = availableWidth;
    // let imageHeight = imageWidth / aspectRatio;

    // // Si no cabe verticalmente, reducimos el ancho proporcionalmente.
    // if (imageHeight > availableHeight) {
    //   imageHeight = availableHeight;
    //   imageWidth = imageHeight * aspectRatio;
    // }

    // const x = (pageWidth - imageWidth) / 2;
    // const y = margin;

    // pdf.addImage(
    //   image,
    //   "PNG",
    //   x,
    //   y,
    //   imageWidth,
    //   imageHeight,
    //   undefined,
    //   "FAST"
    // );

    // const fileName = generateFileName(data.date, data.transportCompany);
    // pdf.save(`${fileName}.pdf`);
  };

  const leftKeys: ExpenseKey[] = [
    'aceite',
    'acpm/gas',
    'aseo',
    'calibracion',
    'cambio de aceite',
    'calibración de aire',
    'despinchada',
    'engrasada',
    'lavado',
    'montada',
    'parqueadero',
    'peajes',
  ];

  const rightKeys: ExpenseKey[] = [
    'comision',
    'conductor',
    'cargue',
    'descargue',
    'hotel',
    'mantenimiento de frenos',
    'mantenimiento de ruedas',
    'mantenimiento de suspensión',
    'mantenimiento del trailer',
    'revisión eléctrica',
    'otros',
  ];

  const labels = Object.fromEntries(expenseFields.map(item => [item.key, item.label])) as Record<ExpenseKey, string>;

  return (
    <main className="app-shell">
      <section className="editor-panel" aria-label="Formulario de GASTOS DEL VIAJE">
        <div className="editor-heading"><span>✎</span><div><h1>GASTOS DEL VIAJE</h1><p>Completa los datos y registra los gastos del recorrido.</p></div></div>
        <div className="editor-fields">
          <label className="field"><span>Fecha</span><input type="date" value={data.date} onChange={e => update('date', e.target.value)} /></label>
          <label className="field"><span>Empresa</span><input value={data.transportCompany} onChange={e => update('transportCompany', e.target.value)} placeholder="Nombre" /></label>
          <label className="field"><span>Origen</span><input value={data.origin} onChange={e => update('origin', e.target.value)} placeholder="Ciudad de origen" /></label>
          <label className="field"><span>Destino</span><input value={data.destination} onChange={e => update('destination', e.target.value)} placeholder="Ciudad de destino" /></label>
          <label className="field"><span>Placas</span><input value={data.placas} onChange={e => update('placas', e.target.value)} placeholder="Placas del vehiculo" /></label>
          <label className="field"><span># de manifiesto</span><input value={data.No_manifiesto} onChange={e => update('No_manifiesto', e.target.value)} placeholder="Número de manifiesto" /></label>
          <div className="field advance-field"><MoneyInput id="realAdvance" label="Anticipo real" value={data.realAdvance} onChange={value => update('realAdvance', value)} /></div>
        </div>
        <div className="editor-section-title">Gastos del viaje</div>
        <div className="editor-expenses">
          {[leftKeys, rightKeys].map((keys, columnIndex) => <div className="expense-column" key={columnIndex}>
            {keys.map(key => <MoneyInput key={key} id={`expense-${key}`} label={labels[key]} value={data.expenses[key]} onChange={value => updateExpense(key, value)} />)}
          </div>)}
        </div>
        <label className="field notes-field"><span>Notas extras</span><textarea rows={3} value={data.notes} onChange={e => update('notes', e.target.value)} placeholder="Observaciones del viaje..." /></label>
        <div className="editor-total"><span>Total de gastos</span><strong>{formatCOP(totalExpenses)}</strong></div>
        <div className="actions"><button type="button" onClick={downloadPDF}>Descargar PDF</button><button type="button" className="secondary" onClick={downloadImage}>Descargar imagen</button></div>
      </section>

      <section className="preview-wrap">
        <div className="preview-caption">Vista previa del documento</div>
        <article className="paper" ref={documentRef}>
          <header className="paper-header"><div className="paper-title">GASTOS DEL VIAJE</div><div className="paper-date"><span>Fecha:</span><strong>{data.date ? new Date(`${data.date}T12:00:00`).toLocaleDateString('es-CO') : '________________'}</strong><span className="calendar-icon">▣</span></div><div className="company-ribbon">EMPRESA DE TRANSPORTE</div><div className="company-value">{data.transportCompany || ' '}</div><div className="truck-icon" aria-hidden="true">🚚</div></header>
          <section className="paper-route"><div><span>ORIGEN:</span><strong>{data.origin || '____________________'}</strong></div><div><span>DESTINO:</span><strong>{data.destination || '____________________'}</strong></div></section>
          <section className="paper-route"><div><span>PLACAS:</span><strong>{data.placas || '____________________'}</strong></div><div><span># MANIFIESTO:</span><strong>{data.No_manifiesto || '____________________'}</strong></div></section>
          <section className="paper-advance"><span>ANTICIPO REAL</span><strong>{formatCOP(data.realAdvance)}</strong></section>
          <br />
          <div className="paper-section-ribbon">GASTOS</div>
          <section className="paper-expenses">
            {[leftKeys, rightKeys].map((keys, columnIndex) => <div className="paper-expense-column" key={columnIndex}>
              {keys.map(key => <div className="paper-expense-row" key={key}><span className="paper-expense-label">{labels[key]}</span><span className="paper-expense-value">{data.expenses[key] ? formatCOP(data.expenses[key]) : '________________'}</span></div>)}
            </div>)}
          </section>
          <div className="paper-total"><span>TOTAL:</span><strong>{formatCOP(totalExpenses)}</strong></div>
          <section className="paper-notes"><strong>Notas extras:</strong><p>{data.notes || ''}</p></section>
          <footer className="paper-footer">GASTOS DEL VIAJE · Registro de gastos</footer>
        </article>
      </section>
    </main>
  );
}
