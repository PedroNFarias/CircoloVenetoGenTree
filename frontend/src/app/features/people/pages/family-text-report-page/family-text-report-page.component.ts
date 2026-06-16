import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PersonRecord, PersonService } from '../../../../core/services/person';
import { RelationshipRecord, RelationshipService } from '../../../../core/services/relationship';

type ReportLine = {
  level: number;
  label: string;
  value: string;
};

@Component({
  selector: 'app-family-text-report-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './family-text-report-page.component.html',
  styleUrl: './family-text-report-page.component.scss'
})
export class FamilyTextReportPageComponent {
  private readonly personService = inject(PersonService);
  private readonly relationshipService = inject(RelationshipService);

  protected readonly isLoading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly searchTerm = signal('');
  protected readonly selectedPersonId = signal<number | null>(null);
  protected readonly people = signal<PersonRecord[]>([]);
  protected readonly relationships = signal<RelationshipRecord[]>([]);
  protected readonly reportLines = signal<ReportLine[]>([]);

  protected readonly filteredPeople = computed(() => {
    const term = this.normalize(this.searchTerm());
    if (term.length < 2) {
      return this.people().slice(0, 10);
    }

    return this.people()
      .filter((person) => this.normalize(this.getPersonDisplayName(person)).includes(term))
      .slice(0, 20);
  });

  protected readonly selectedPerson = computed(() => {
    const id = this.selectedPersonId();
    return id === null ? null : this.people().find((person) => Number(person.id) === id) ?? null;
  });

  constructor() {
    this.loadData();
  }

  protected updateSearchTerm(value: string): void {
    this.searchTerm.set(value);
  }

  protected selectPerson(person: PersonRecord): void {
    this.selectedPersonId.set(Number(person.id));
    this.searchTerm.set(this.getPersonDisplayName(person));
    this.buildReport(person);
  }

  protected getPersonDisplayName(person: Pick<PersonRecord, 'nome' | 'sobrenome'>): string {
    return [person.nome, person.sobrenome ?? ''].filter((item) => item.trim().length > 0).join(' ');
  }

  protected formatDate(date: string | null): string {
    if (!date) {
      return 'Nao informado';
    }

    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) {
      return date;
    }

    const [, year, month, day] = match;
    return `${day}/${month}/${year}`;
  }

  protected isSelectedPerson(person: PersonRecord): boolean {
    return this.selectedPersonId() === Number(person.id);
  }

  protected downloadHtml(): void {
    const person = this.selectedPerson();
    if (!person || this.reportLines().length === 0) {
      return;
    }

    const title = `Relatorio familiar - ${this.getPersonDisplayName(person)}`;
    const rows = this.reportLines()
      .map((line) => `<tr><td>${'&nbsp;'.repeat(line.level * 6)}${this.escapeHtml(line.label)}</td><td>${this.escapeHtml(line.value)}</td></tr>`)
      .join('');
    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>${this.escapeHtml(title)}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #222; margin: 32px; }
    h1 { margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; }
    td { border-bottom: 1px solid #ddd; padding: 8px 6px; vertical-align: top; }
    td:first-child { width: 34%; font-weight: 700; }
  </style>
</head>
<body>
  <h1>${this.escapeHtml(title)}</h1>
  <p>Gerado pelo sistema Circolo Veneto.</p>
  <table>${rows}</table>
</body>
</html>`;

    this.downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), this.buildFileName(person, 'html'));
  }

  protected downloadPdf(): void {
    const person = this.selectedPerson();
    if (!person || this.reportLines().length === 0) {
      return;
    }

    const title = `Relatorio familiar - ${this.getPersonDisplayName(person)}`;
    const textLines = [
      title,
      'Gerado pelo sistema Circolo Veneto.',
      '',
      ...this.reportLines().map((line) => `${'  '.repeat(line.level)}${line.label}: ${line.value}`)
    ];
    const pdf = this.createPdf(textLines);

    this.downloadBlob(new Blob([pdf], { type: 'application/pdf' }), this.buildFileName(person, 'pdf'));
  }

  private loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    forkJoin({
      people: this.personService.getAllPeople(),
      relationships: this.relationshipService.getAllRelationships()
    }).subscribe({
      next: ({ people, relationships }) => {
        this.people.set(people);
        this.relationships.set(relationships);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Nao foi possivel carregar pessoas e relacoes familiares.');
        this.isLoading.set(false);
      }
    });
  }

  private buildReport(root: PersonRecord): void {
    const lines: ReportLine[] = [];
    lines.push({ level: 0, label: 'Pessoa base', value: this.formatPerson(root) });

    this.addSection(lines, 'Conjuges', this.getRelatedPeople(Number(root.id), 'SPOUSE'));
    this.addSection(lines, 'Pais', this.getRelatedPeople(Number(root.id), 'CHILD'));
    this.addSection(lines, 'Filhos', this.getRelatedPeople(Number(root.id), 'PARENT'));

    lines.push({ level: 0, label: 'Ascendencia', value: 'Avos e geracoes anteriores' });
    this.appendAncestors(lines, Number(root.id), 1, new Set<number>());

    lines.push({ level: 0, label: 'Descendencia', value: 'Filhos, netos e geracoes seguintes' });
    this.appendDescendants(lines, Number(root.id), 1, new Set<number>());

    this.reportLines.set(lines);
  }

  private addSection(lines: ReportLine[], title: string, people: PersonRecord[]): void {
    lines.push({ level: 0, label: title, value: people.length === 0 ? 'Nenhum registro encontrado' : `${people.length} registro(s)` });
    for (const person of people) {
      lines.push({ level: 1, label: this.getPersonDisplayName(person), value: this.formatPersonDetails(person) });
    }
  }

  private appendAncestors(lines: ReportLine[], personId: number, level: number, visited: Set<number>): void {
    if (visited.has(personId)) {
      return;
    }
    visited.add(personId);

    const parents = this.getRelatedPeople(personId, 'CHILD');
    if (parents.length === 0 && level === 1) {
      lines.push({ level: 1, label: 'Sem ascendentes cadastrados', value: '-' });
      return;
    }

    for (const parent of parents) {
      lines.push({ level, label: this.getGenerationLabel(level, 'ancestor'), value: this.formatPerson(parent) });
      this.appendAncestors(lines, Number(parent.id), level + 1, new Set(visited));
    }
  }

  private appendDescendants(lines: ReportLine[], personId: number, level: number, visited: Set<number>): void {
    if (visited.has(personId)) {
      return;
    }
    visited.add(personId);

    const children = this.getRelatedPeople(personId, 'PARENT');
    if (children.length === 0 && level === 1) {
      lines.push({ level: 1, label: 'Sem descendentes cadastrados', value: '-' });
      return;
    }

    for (const child of children) {
      lines.push({ level, label: this.getGenerationLabel(level, 'descendant'), value: this.formatPerson(child) });
      this.appendDescendants(lines, Number(child.id), level + 1, new Set(visited));
    }
  }

  private getRelatedPeople(personId: number, relationType: RelationshipRecord['relationType']): PersonRecord[] {
    const relatedIds = this.relationships()
      .filter((relationship) => relationship.personId === personId && relationship.relationType === relationType)
      .map((relationship) => relationship.relatedPersonId);

    return [...new Set(relatedIds)]
      .map((id) => this.people().find((person) => Number(person.id) === id))
      .filter((person): person is PersonRecord => person !== undefined)
      .sort((left, right) => this.getPersonDisplayName(left).localeCompare(this.getPersonDisplayName(right)));
  }

  private getGenerationLabel(level: number, direction: 'ancestor' | 'descendant'): string {
    if (direction === 'ancestor') {
      if (level === 1) return 'Pai/Mae';
      if (level === 2) return 'Avo/Avo';
      if (level === 3) return 'Bisavo/Bisavo';
      return `${level - 1}a geracao anterior`;
    }

    if (level === 1) return 'Filho/Filha';
    if (level === 2) return 'Neto/Neta';
    if (level === 3) return 'Bisneto/Bisneta';
    return `${level}a geracao descendente`;
  }

  private formatPerson(person: PersonRecord): string {
    return `${this.getPersonDisplayName(person)} (ID ${person.id}) - ${this.formatPersonDetails(person)}`;
  }

  private formatPersonDetails(person: PersonRecord): string {
    return `Nascimento: ${this.formatDate(person.data_nascimento)} | Obito: ${this.formatDate(person.data_obito)} | Sexo: ${person.sexo ?? 'Nao informado'}`;
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  private buildFileName(person: PersonRecord, extension: 'html' | 'pdf'): string {
    const name = this.normalize(this.getPersonDisplayName(person))
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    return `relatorio-familiar-${name || person.id}.${extension}`;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    URL.revokeObjectURL(url);
  }

  private createPdf(lines: string | string[]): string {
    const safeLines = (Array.isArray(lines) ? lines : lines.split('\n')).map((line) =>
      this.sanitizePdfLine(line)
    );
    const pages = this.chunkLines(safeLines, 52);
    const objects: string[] = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'
    ];
    const pageObjectNumbers: number[] = [];

    pages.forEach((pageLines) => {
      const content = this.buildPdfContent(pageLines);
      const contentObjectNumber = objects.length + 1;
      objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      const pageObjectNumber = objects.length + 1;
      pageObjectNumbers.push(pageObjectNumber);
      objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`);
    });

    objects[1] = `<< /Type /Pages /Kids [${pageObjectNumbers.map((number) => `${number} 0 R`).join(' ')}] /Count ${pageObjectNumbers.length} >>`;

    return this.serializePdf(objects);
  }

  private sanitizePdfLine(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\x20-\x7E]/g, '');
  }

  private chunkLines(lines: string[], pageSize: number): string[][] {
    const chunks: string[][] = [];
    for (let index = 0; index < lines.length; index += pageSize) {
      chunks.push(lines.slice(index, index + pageSize));
    }

    return chunks.length > 0 ? chunks : [[]];
  }

  private buildPdfContent(lines: string[]): string {
    const text = lines
      .map((line, index) => `1 0 0 1 48 ${790 - index * 14} Tm (${this.escapePdfText(line.slice(0, 110))}) Tj`)
      .join('\n');

    return `BT\n/F1 10 Tf\n${text}\nET`;
  }

  private escapePdfText(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }

  private serializePdf(objects: string[]): string {
    let pdf = '%PDF-1.4\n';
    const offsets: number[] = [0];

    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    offsets.slice(1).forEach((offset) => {
      pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    });
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return pdf;
  }
}
