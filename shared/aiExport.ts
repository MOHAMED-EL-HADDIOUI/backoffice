export type ExportMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

const roleLabels: Record<Exclude<ExportMessage["role"], "system">, string> = {
  user: "Utilisateur",
  assistant: "Assistant",
};

export function buildTextExport(messages: ExportMessage[]): string {
  return messages
    .filter(message => message.role !== "system")
    .map(message => {
      const label =
        message.role === "user" ? roleLabels.user : roleLabels.assistant;
      return `${label}\n${message.content.trim()}`;
    })
    .join("\n\n");
}

function escapePdfText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
}

function wrapLines(value: string, maxChars = 92): string[] {
  return value.split(/\r?\n/).flatMap(line => {
    if (!line) return [""];
    const words = line.split(/\s+/);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (next.length > maxChars && current) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current) lines.push(current);
    return lines;
  });
}

function latin1Bytes(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index += 1) {
    bytes[index] = value.charCodeAt(index) & 0xff;
  }
  return bytes;
}

export function buildPdfExport(messages: ExportMessage[]): Uint8Array {
  const lines = wrapLines(buildTextExport(messages));
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += 45)
    pages.push(lines.slice(index, index + 45));
  if (pages.length === 0) pages.push([""]);

  const objects: string[] = [];
  const pageObjectIds: number[] = [];
  const contentObjectIds: number[] = [];
  const fontObjectId = 3;
  const pagesObjectId = 2;
  const catalogObjectId = 1;
  const infoObjectId = 4;
  let nextObjectId = 5;

  for (const pageLines of pages) {
    pageObjectIds.push(nextObjectId++);
    contentObjectIds.push(nextObjectId++);
  }

  objects[catalogObjectId] =
    `<< /Type /Catalog /Pages ${pagesObjectId} 0 R /Lang (fr-FR) /ViewerPreferences << /DisplayDocTitle true >> >>`;
  objects[pagesObjectId] =
    `<< /Type /Pages /Kids [${pageObjectIds.map(id => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>`;
  objects[fontObjectId] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[infoObjectId] =
    "<< /Title (SMB Back Office - AI Export) /Author (SMB Back Office) /Subject (Export de conversation IA) /Lang (fr-FR) >>";

  pages.forEach((pageLines, pageIndex) => {
    const pageId = pageObjectIds[pageIndex];
    const contentId = contentObjectIds[pageIndex];
    const commands = ["BT", "/F1 11 Tf", "50 790 Td", "14 TL"];
    pageLines.forEach((line, index) => {
      if (index > 0) commands.push("T*");
      commands.push(`(${escapePdfText(line)}) Tj`);
    });
    commands.push("ET");
    const stream = commands.join("\n");
    objects[pageId] =
      `<< /Type /Page /Parent ${pagesObjectId} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontObjectId} 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] =
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets: number[] = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1)
    pdf += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length} /Root ${catalogObjectId} 0 R /Info ${infoObjectId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return latin1Bytes(pdf);
}
