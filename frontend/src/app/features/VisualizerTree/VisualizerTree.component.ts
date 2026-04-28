import { Component, OnInit, ElementRef, ViewChild } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrgChart } from 'd3-org-chart';

interface Person {
  id: number;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
}

interface Relationship {
  id: string;
  personId: number;
  relatedPersonId: number;
  relationType: 'PARENT' | 'CHILD' | 'SPOUSE';
}

interface ChartNode {
  id: string;
  parentId: string | null;
  name: string;
  gender: string | null;
  birth: string | null;
  death: string | null;
  spouseName?: string | null;
  spouseGender?: string | null;
  spouseBirth?: string | null;
  spouseDeath?: string | null;
}

@Component({
  selector: 'app-visualizer-tree',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './VisualizerTree.component.html',
  styleUrls: ['./VisualizerTree.component.scss']
})
export class VisualizerTreeComponent implements OnInit {
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef;

  searchName: string = '';
  people: Person[] = [];
  relationships: Relationship[] = [];

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.http
      .get<Person[]>('http://localhost:3000/api/people/getAllPeople')
      .subscribe(people => {
        this.people = people;

        this.http
          .get<Relationship[]>('http://localhost:3000/api/relationships/getAllRelationships')
          .subscribe(rels => {
            this.relationships = rels;
          });
      });
  }

  buildTree(rootId: number): ChartNode[] {
    const nodes: ChartNode[] = [];
    const visited = new Set<number>();
    const personMap = new Map(this.people.map(p => [p.id, p]));

    const formatYear = (date: string | null) =>
      date ? date.substring(0, 4) : null;

    const traverse = (personId: number, parentId: string | null) => {
      if (visited.has(personId)) return;
      visited.add(personId);

      const person = personMap.get(personId);
      if (!person) return;

      const spouseRel = this.relationships.find(
        r =>
          r.personId === personId &&
          r.relationType === 'SPOUSE' &&
          !visited.has(r.relatedPersonId)
      );

      const spouse = spouseRel
        ? personMap.get(spouseRel.relatedPersonId)
        : null;

      const nodeId = spouse
        ? `couple-${Math.min(personId, spouseRel!.relatedPersonId)}-${Math.max(personId, spouseRel!.relatedPersonId)}`
        : String(personId);

      if (spouse && spouseRel) {
        visited.add(spouseRel.relatedPersonId);
      }

      nodes.push({
        id: nodeId,
        parentId,
        name:
          person.nome +
          (person.sobrenome ? ' ' + person.sobrenome : ''),
        gender: person.sexo,
        birth: formatYear(person.data_nascimento),
        death: formatYear(person.data_obito),
        spouseName: spouse
          ? `${spouse.nome} ${spouse.sobrenome ?? ''}`.trim()
          : null,
        spouseGender: spouse?.sexo ?? null,
        spouseBirth: spouse
          ? formatYear(spouse.data_nascimento)
          : null,
        spouseDeath: spouse
          ? formatYear(spouse.data_obito)
          : null
      });

      const childIds = new Set<number>();
      const parentIds = spouse && spouseRel
        ? [personId, spouseRel.relatedPersonId]
        : [personId];

      for (const pid of parentIds) {
        this.relationships
          .filter(
            r => r.personId === pid && r.relationType === 'PARENT'
          )
          .forEach(r => childIds.add(r.relatedPersonId));
      }

      for (const childId of childIds) {
        traverse(childId, nodeId);
      }
    };

    traverse(rootId, null);
    return nodes;
  }

  search(): void {
    const name = this.searchName?.trim().toLowerCase();
    if (!name) return;

    const found = this.people.find(p =>
      `${p.nome} ${p.sobrenome ?? ''}`
        .toLowerCase()
        .includes(name)
    );

    if (!found) {
      alert('Pessoa não encontrada!');
      return;
    }

    const nodes = this.buildTree(found.id);
    this.renderChart(nodes);
  }

  renderChart(nodes: ChartNode[]): void {
    new OrgChart()
      .container(this.chartContainer.nativeElement)
      .data(nodes)
      .nodeWidth((d: any) =>
        d.data.spouseName ? 340 : 180
      )
      .nodeHeight(() => 110)
      .nodeContent((d: any) => {
        const n = d.data as any;

        const card = (
          name: string,
          gender: string | null,
          birth: string | null,
          death: string | null
        ) => {
          const color =
            gender === 'M'
              ? '#4f9cf9'
              : gender === 'F'
              ? '#f97eb4'
              : '#aaa';

          const years = birth || death
            ? `<p style="margin:2px 0;font-size:11px;color:#888">${birth ?? '?'} – ${death ?? ''}</p>`
            : '';

          return `
            <div style="flex:1;padding:10px;text-align:center;border:2px solid ${color};border-radius:10px;background:#fff;">
              <div style="width:36px;height:36px;border-radius:50%;background:${color};margin:0 auto 6px;display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:15px;">
                ${name[0]}
              </div>
              <p style="margin:0;font-weight:bold;font-size:13px;">${name}</p>
              ${years}
            </div>
          `;
        };

        const content = n.spouseName
          ? `<div style="display:flex;gap:6px;padding:6px;">
              ${card(n.name, n.gender, n.birth, n.death)}
              <div style="display:flex;align-items:center;font-size:18px;color:#aaa;">♥</div>
              ${card(n.spouseName, n.spouseGender, n.spouseBirth, n.spouseDeath)}
             </div>`
          : `<div style="padding:6px;">${card(n.name, n.gender, n.birth, n.death)}</div>`;

        return `<div style="font-family:sans-serif;box-shadow:0 2px 8px rgba(0,0,0,0.1);border-radius:12px;background:#fff;">${content}</div>`;
      })
      .render();
  }
}
