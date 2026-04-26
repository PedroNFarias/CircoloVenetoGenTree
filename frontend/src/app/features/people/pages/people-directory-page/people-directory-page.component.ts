import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PersonRecord, PersonRelationRecord, PersonService } from '../../../../core/services/person';

@Component({
  selector: 'app-people-directory-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './people-directory-page.component.html',
  styleUrl: './people-directory-page.component.scss'
})
export class PeopleDirectoryPageComponent implements OnInit {
  private readonly personService = inject(PersonService);

  protected readonly isLoading = signal(true);
  protected readonly isLoadingRelations = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly relationErrorMessage = signal('');
  protected readonly searchTerm = signal('');
  protected readonly people = signal<PersonRecord[]>([]);
  protected readonly selectedPerson = signal<PersonRecord | null>(null);
  protected readonly relations = signal<PersonRelationRecord[]>([]);

  protected readonly filteredPeople = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.people();
    }

    return this.people().filter((person) => {
      const fullName = this.getFullName(person).toLowerCase();
      const notes = person.observacoes?.toLowerCase() ?? '';
      return fullName.includes(term) || notes.includes(term) || String(person.id).includes(term);
    });
  });

  protected readonly parentRelations = computed(() =>
    this.relations().filter((relation) => relation.relationType === 'CHILD')
  );

  protected readonly childRelations = computed(() =>
    this.relations().filter((relation) => relation.relationType === 'PARENT')
  );

  protected readonly spouseRelations = computed(() =>
    this.relations().filter((relation) => relation.relationType === 'SPOUSE')
  );

  ngOnInit(): void {
    this.loadPeople();
  }

  protected updateSearchTerm(value: string): void {
    this.searchTerm.set(value);
  }

  protected selectPerson(person: PersonRecord): void {
    this.selectedPerson.set(person);
    this.relationErrorMessage.set('');
    this.relations.set([]);
    this.isLoadingRelations.set(true);

    this.personService.getPersonRelations(person.id).subscribe({
      next: (relations) => {
        this.relations.set(relations);
        this.isLoadingRelations.set(false);
      },
      error: () => {
        this.relationErrorMessage.set('Nao foi possivel carregar as relacoes desta pessoa.');
        this.isLoadingRelations.set(false);
      }
    });
  }

  protected getFullName(person: Pick<PersonRecord, 'nome' | 'sobrenome'>): string {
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

  private loadPeople(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.personService.getAllPeople().subscribe({
      next: (people) => {
        this.people.set(people);
        this.isLoading.set(false);

        if (people.length > 0) {
          this.selectPerson(people[0]);
        }
      },
      error: () => {
        this.errorMessage.set('Nao foi possivel carregar as pessoas cadastradas.');
        this.isLoading.set(false);
      }
    });
  }
}
