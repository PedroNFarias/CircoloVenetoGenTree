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
  isPhantom?: boolean;
}

const PHANTOM_ID = '__phantom_root__';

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

  private formatYear(date: string | null): string | null {
    return date ? date.substring(0, 4) : null;
  }

  private getPersonLabel(person: Person): string {
    return `${person.nome}${person.sobrenome ? ' ' + person.sobrenome : ''}`;
  }

  private findRoots(personId: number, visited: Set<number> = new Set()): number[] {
    if (visited.has(personId)) {
      return [];
    }
    visited.add(personId);

    const parentRels = this.relationships.filter(
      r => r.personId === personId && r.relationType === 'CHILD'
    );

    if (parentRels.length === 0) {
      return [personId];
    }

    const roots: number[] = [];
    for (const rel of parentRels) {
      const branchRoots = this.findRoots(rel.relatedPersonId, visited);
      roots.push(...branchRoots);
    }
    return [...new Set(roots)];
  }

  buildTree(rootId: number): ChartNode[] {
    const nodes: ChartNode[] = [];
    const visited = new Set<number>();
    const personMap = new Map(this.people.map(p => [p.id, p]));

    const traverse = (personId: number, parentNodeId: string | null) => {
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
      const spouse = spouseRel ? personMap.get(spouseRel.relatedPersonId) : null;

      const nodeId = spouse
        ? `couple-${Math.min(personId, spouseRel!.relatedPersonId)}-${Math.max(personId, spouseRel!.relatedPersonId)}`
        : String(personId);

      if (spouse && spouseRel) {
        visited.add(spouseRel.relatedPersonId);
      }

      nodes.push({
        id: nodeId,
        parentId: parentNodeId,
        name: this.getPersonLabel(person),
        gender: person.sexo,
        birth: this.formatYear(person.data_nascimento),
        death: this.formatYear(person.data_obito),
        spouseName: spouse ? this.getPersonLabel(spouse) : null,
        spouseGender: spouse?.sexo ?? null,
        spouseBirth: spouse ? this.formatYear(spouse.data_nascimento) : null,
        spouseDeath: spouse ? this.formatYear(spouse.data_obito) : null,
        isPhantom: false,
      });

      const parentIds = spouse && spouseRel
        ? [personId, spouseRel.relatedPersonId]
        : [personId];

      const childIds = new Set<number>();
      for (const pid of parentIds) {
        this.relationships
          .filter(r => r.personId === pid && r.relationType === 'PARENT')
          .forEach(r => childIds.add(r.relatedPersonId));
      }

      for (const childId of childIds) {
        traverse(childId, nodeId);
      }
    };

    const primaryRoots = this.findRoots(rootId);

    nodes.push({
      id: PHANTOM_ID,
      parentId: null,
      name: '',
      gender: null,
      birth: null,
      death: null,
      isPhantom: true,
    });

    for (const root of primaryRoots) {
      traverse(root, PHANTOM_ID);
    }

    const topNodes = nodes.filter(n => n.parentId === PHANTOM_ID && !n.isPhantom);
    for (const topNode of topNodes) {
      const match = topNode.id.match(/^couple-(\d+)-(\d+)$/);
      const personIds: number[] = match
        ? [Number(match[1]), Number(match[2])]
        : [Number(topNode.id)];

      for (const pid of personIds) {
        const spouseRoots = this.findRoots(pid);
        for (const sr of spouseRoots) {
          if (!visited.has(sr)) {
            traverse(sr, PHANTOM_ID);
          }
        }
      }
    }

    return nodes;
  }

  search(): void {
    const name = this.searchName?.trim().toLowerCase();
    if (!name) return;

    const found = this.people.find(p =>
      this.getPersonLabel(p).toLowerCase().includes(name)
    );

    if (!found) {
      alert('Pessoa não encontrada!');
      return;
    }

    const nodes = this.buildTree(found.id);
    this.renderChart(nodes);
  }

  renderChart(nodes: ChartNode[]): void {
    const isPhantom = (d: any) => d.data.id === PHANTOM_ID;

    new OrgChart()
      .container(this.chartContainer.nativeElement)
      .data(nodes)

      .nodeWidth((d: any) => {
        if (isPhantom(d)) return 1;
        return d.data.spouseName ? 340 : 180;
      })
      .nodeHeight((d: any) => {
        if (isPhantom(d)) return 1;
        return 110;
      })

      .nodeContent((d: any) => {
        if (isPhantom(d)) return '';

        const n = d.data as ChartNode;

        const card = (
          name: string,
          gender: string | null,
          birth: string | null,
          death: string | null
        ) => {
          const color =
            gender === 'M' ? '#4f9cf9'
            : gender === 'F' ? '#f97eb4'
            : '#aaa';

          const initials = name
            .split(' ')
            .slice(0, 2)
            .map(w => w[0])
            .join('');

          const years =
            birth || death
              ? `<p style="margin:2px 0;font-size:11px;color:#888;">${birth ?? '?'} – ${death ?? ''}</p>`
              : '';

          return `
            <div style="flex:1;padding:10px;text-align:center;border:2px solid ${color};border-radius:10px;background:#fff;">
              <div style="
                width:36px;height:36px;border-radius:50%;background:${color};
                margin:0 auto 6px;display:flex;align-items:center;
                justify-content:center;color:#fff;font-weight:bold;font-size:14px;">
                ${initials}
              </div>
              <p style="margin:0;font-weight:bold;font-size:13px;line-height:1.2;">${name}</p>
              ${years}
            </div>`;
        };

        const inner = n.spouseName
          ? `<div style="display:flex;gap:6px;padding:6px;align-items:center;">
               ${card(n.name, n.gender, n.birth, n.death)}
               <div style="font-size:18px;color:#aaa;">♥</div>
               ${card(n.spouseName, n.spouseGender ?? null, n.spouseBirth ?? null, n.spouseDeath ?? null)}
             </div>`
          : `<div style="padding:6px;">${card(n.name, n.gender, n.birth, n.death)}</div>`;

        return `<div style="
          font-family:sans-serif;
          box-shadow:0 2px 8px rgba(0,0,0,0.12);
          border-radius:12px;
          background:#fff;
          overflow:hidden;">
          ${inner}
        </div>`;
      })

      .linkUpdate(function (this: SVGPathElement, d: any) {
        const isFromPhantom = d.source?.data?.id === PHANTOM_ID;
        (this as SVGPathElement).style.stroke = isFromPhantom ? 'transparent' : '#cbd5e1';
        (this as SVGPathElement).style.strokeWidth = isFromPhantom ? '0' : '2';
      })

      .render();
  }
}
