import { jsPDF } from "jspdf";
import { fmtDateTime } from "@/lib/format";

const HEAD = ["Data e hora", "Pessoa", "Nome do Acesso", "Loja/unidade", "Equipamento/porta", "Evento"];

export function toRows(events, people, devices) {
  return events.map((e) => {
    const p = people[e.person_id];
    const d = devices[e.device_id];
    return [
      fmtDateTime(e.event_time),
      p ? p.name : "Pessoa não identificada no cadastro",
      p?.access_name || (e.enrollid ?? ""),
      e.store || "",
      [d?.name || e.device_sn, e.door].filter(Boolean).join(" / "),
      e.event_code != null ? `Código ${e.event_code}` : "",
    ];
  });
}

function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function exportCsv(rows) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const text = [HEAD, ...rows].map((r) => r.map(q).join(";")).join("\r\n");
  save(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }), "relatorio-acessos.csv");
}

export function exportPdf(rows, periodo) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const cols = [0, 115, 330, 370, 500, 700].map((x) => x + 30);
  let y = 40;
  const header = () => {
    doc.setFontSize(10);
    doc.setFont(undefined, "bold");
    HEAD.forEach((h, i) => doc.text(h, cols[i], y));
    doc.setFont(undefined, "normal");
    y += 16;
  };
  doc.setFontSize(14);
  doc.text("Relatório de acessos · Câmara Fria", 30, y);
  y += 16;
  doc.setFontSize(9);
  doc.text(`${periodo} · gerado em ${fmtDateTime(new Date().toISOString())}`, 30, y);
  y += 22;
  header();
  rows.forEach((r) => {
    if (y > 560) { doc.addPage(); y = 40; header(); }
    doc.setFontSize(9);
    r.forEach((c, i) => doc.text(String(c).slice(0, i === 1 ? 38 : 30), cols[i], y));
    y += 14;
  });
  doc.save("relatorio-acessos.pdf");
}