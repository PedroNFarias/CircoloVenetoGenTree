import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Chart, Data, TreeDatum, createChart, handlers } from 'family-chart';

interface Person {
  id: number;
  nome: string;
  sobrenome: string | null;
  sexo: string | null;
  data_nascimento: string | null;
  data_obito: string | null;
  observacoes: string | null;
}

interface Relationship {
  id: string;
  personId: number;
  relatedPersonId: number;
  relationType: 'PARENT' | 'CHILD' | 'SPOUSE' | 'SIBLING';
}

@Component({
  selector: 'app-visualizer-tree',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './VisualizerTree.component.html',
  styleUrls: ['./VisualizerTree.component.scss']
})
export class VisualizerTreeComponent implements OnInit, OnDestroy {
  @ViewChild('chartContainer', { static: true }) chartContainer!: ElementRef<HTMLElement>;
  @ViewChild('treePanel', { static: true }) treePanel!: ElementRef<HTMLElement>;

  searchName = '';
  people: Person[] = [];
  relationships: Relationship[] = [];
  showSuggestions = false;
  zoomPercent = 100;
  isFullscreen = false;
  branchNotice = '';

  private chart?: Chart;
  private personMap = new Map<number, Person>();
  selectedPersonId?: number;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.chartContainer.nativeElement.replaceChildren();
  }

  @HostListener('document:fullscreenchange')
  onFullscreenChange(): void {
    this.isFullscreen = document.fullscreenElement === this.treePanel.nativeElement;
    window.setTimeout(() => this.fitTree(), 100);
  }

  loadData(): void {
    this.http
      .get<Person[]>('http://localhost:3000/api/people/getAllPeople')
      .subscribe(people => {
        this.people = people;
        this.personMap = new Map(people.map(person => [person.id, person]));

        this.http
          .get<Relationship[]>('http://localhost:3000/api/relationships/getAllRelationships')
          .subscribe(relationships => {
            this.relationships = relationships;
          });
      });
  }

  formatDate(date: string | null): string {
    if (!date) {
      return 'Nao informado';
    }

    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : date;
  }

  private formatYear(date: string | null): string {
    return date?.substring(0, 4) ?? '';
  }

  private getPersonLabel(person: Person): string {
    return `${person.nome}${person.sobrenome ? ` ${person.sobrenome}` : ''}`;
  }

  get filteredSuggestions(): Person[] {
    const term = this.normalize(this.searchName);
    if (term.length < 2) {
      return [];
    }

    return this.people
      .filter(person => this.normalize(this.getPersonLabel(person)).includes(term))
      .sort((left, right) => {
        const leftName = this.normalize(this.getPersonLabel(left));
        const rightName = this.normalize(this.getPersonLabel(right));
        const leftStarts = leftName.startsWith(term) ? 0 : 1;
        const rightStarts = rightName.startsWith(term) ? 0 : 1;

        return leftStarts - rightStarts || leftName.localeCompare(rightName);
      })
      .slice(0, 8);
  }

  onSearchInput(): void {
    this.showSuggestions = true;
  }

  hideSuggestions(): void {
    window.setTimeout(() => {
      this.showSuggestions = false;
    }, 160);
  }

  selectSuggestion(person: Person): void {
    this.searchName = this.getPersonLabel(person);
    this.showSuggestions = false;
    this.renderPersonTree(person);
  }

  getPersonDisplayName(person: Person): string {
    return this.getPersonLabel(person);
  }

  getBirthCity(person: Person): string {
    const match = (person.observacoes ?? '').match(/Cidade de nascimento:\s*([^|;\n]+)/i);
    return match?.[1]?.trim() || 'Nao informado';
  }

  getParentNames(person: Person): string {
    const parents = this.getParentIds(person.id)
      .map(parentId => this.personMap.get(parentId))
      .filter((parent): parent is Person => parent !== undefined)
      .map(parent => this.getPersonLabel(parent));

    return parents.length > 0 ? parents.join(' e ') : 'Nao informado';
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private getParentIds(personId: number): number[] {
    const ids = new Set<number>();

    for (const relationship of this.relationships) {
      if (relationship.relationType === 'CHILD' && relationship.personId === personId) {
        ids.add(relationship.relatedPersonId);
      }
      if (relationship.relationType === 'PARENT' && relationship.relatedPersonId === personId) {
        ids.add(relationship.personId);
      }
    }

    return [...ids].filter(id => this.personMap.has(id));
  }

  private getChildIds(personId: number): number[] {
    const ids = new Set<number>();

    for (const relationship of this.relationships) {
      if (relationship.relationType === 'PARENT' && relationship.personId === personId) {
        ids.add(relationship.relatedPersonId);
      }
      if (relationship.relationType === 'CHILD' && relationship.relatedPersonId === personId) {
        ids.add(relationship.personId);
      }
    }

    return [...ids].filter(id => this.personMap.has(id));
  }

  private getSpouseIds(personId: number): number[] {
    const ids = new Set<number>();

    for (const relationship of this.relationships) {
      if (relationship.relationType !== 'SPOUSE') {
        continue;
      }
      if (relationship.personId === personId) {
        ids.add(relationship.relatedPersonId);
      }
      if (relationship.relatedPersonId === personId) {
        ids.add(relationship.personId);
      }
    }

    return [...ids].filter(id => this.personMap.has(id));
  }

  private buildFamilyData(mainPersonId: number): Data {
    const data: Data = this.people.map(person => ({
      id: String(person.id),
      data: {
        gender: person.sexo === 'F' ? 'F' : 'M',
        name: this.getPersonLabel(person),
        birth: this.formatYear(person.data_nascimento),
        death: this.formatYear(person.data_obito),
        years: person.data_nascimento || person.data_obito
          ? `${this.formatYear(person.data_nascimento) || '?'} - ${this.formatYear(person.data_obito)}`
          : 'Datas nao informadas',
        selected: person.id === mainPersonId
      },
      rels: {
        parents: this.getParentIds(person.id).map(String),
        spouses: this.getSpouseIds(person.id).map(String),
        children: this.getChildIds(person.id).map(String)
      }
    }));

    const mainIndex = data.findIndex(datum => datum.id === String(mainPersonId));
    if (mainIndex > 0) {
      data.unshift(data.splice(mainIndex, 1)[0]);
    }

    return data;
  }

  search(): void {
    const normalizedName = this.normalize(this.searchName);
    if (!normalizedName) {
      return;
    }

    const found =
      this.people.find(person => this.normalize(this.getPersonLabel(person)) === normalizedName) ??
      this.filteredSuggestions[0] ??
      this.people.find(person => this.normalize(this.getPersonLabel(person)).includes(normalizedName));

    if (!found) {
      alert('Pessoa nao encontrada!');
      return;
    }

    this.searchName = this.getPersonLabel(found);
    this.showSuggestions = false;
    this.renderPersonTree(found);
  }

  zoomIn(): void {
    this.changeZoom(1.2);
  }

  zoomOut(): void {
    this.changeZoom(0.8);
  }

  fitTree(): void {
    this.chart?.updateTree({ tree_position: 'fit', transition_time: 300 });
    window.setTimeout(() => this.syncZoomPercent(), 400);
  }

  centerSelectedPerson(): void {
    this.chart?.updateTree({ tree_position: 'main_to_middle', transition_time: 300 });
    window.setTimeout(() => this.syncZoomPercent(), 400);
  }

  async toggleFullscreen(): Promise<void> {
    const panel = this.treePanel.nativeElement;
    if (document.fullscreenElement === panel) {
      await document.exitFullscreen();
      return;
    }
    await panel.requestFullscreen();
  }

  private renderPersonTree(person: Person): void {
    this.selectedPersonId = person.id;
    this.branchNotice = this.buildBranchNotice(person.id);
    const data = this.buildFamilyData(person.id);
    const container = this.chartContainer.nativeElement;
    container.replaceChildren();

    this.chart = createChart(container, data)
      .setOrientationVertical()
      .setCardXSpacing(190)
      .setCardYSpacing(135)
      .setAncestryDepth(20)
      .setShowSiblingsOfMain(false)
      .setSingleParentEmptyCard(false)
      .setTransitionTime(300);

    this.chart
      .setCardSvg()
      .setCardDim({
        w: 170,
        h: 78,
        text_x: 14,
        text_y: 19,
        img_w: 54,
        img_h: 54,
        img_x: 8,
        img_y: 16
      })
      .setCardDisplay(['name', 'years'])
      .setMiniTree(false)
      .setOnCardClick((_event: MouseEvent, datum: TreeDatum) => {
        const selected = this.personMap.get(Number(datum.data.id));
        if (!selected) {
          return;
        }
        this.searchName = this.getPersonLabel(selected);
        this.renderPersonTree(selected);
      });

    this.chart.updateMainId(String(person.id)).updateTree({ initial: true, tree_position: 'fit' });
    window.setTimeout(() => this.syncZoomPercent(), 400);
  }

  private changeZoom(amount: number): void {
    const svg = this.chart?.svg;
    if (!svg) {
      return;
    }

    handlers.manualZoom({ amount, svg, transition_time: 200 });
    window.setTimeout(() => this.syncZoomPercent(), 300);
  }

  private syncZoomPercent(): void {
    const svg = this.chart?.svg;
    this.zoomPercent = svg ? Math.round(handlers.getCurrentZoom(svg).k * 100) : 100;
  }

  private buildBranchNotice(personId: number): string {
    const parentIds = this.getParentIds(personId);
    if (parentIds.length === 0) {
      return 'Nao existem pais cadastrados para continuar a ascendencia desta pessoa.';
    }

    if (parentIds.length === 1) {
      const parent = this.personMap.get(parentIds[0]);
      return `Somente ${parent ? this.getPersonLabel(parent) : 'um dos pais'} esta cadastrado nesta geracao.`;
    }

    const branchesWithoutAncestors = parentIds
      .filter(parentId => this.getParentIds(parentId).length === 0)
      .map(parentId => this.personMap.get(parentId))
      .filter((parent): parent is Person => parent !== undefined)
      .map(parent => this.getPersonLabel(parent));

    if (branchesWithoutAncestors.length === 0) {
      return '';
    }

    return `Sem antecessores cadastrados para: ${branchesWithoutAncestors.join(' e ')}.`;
  }
}
