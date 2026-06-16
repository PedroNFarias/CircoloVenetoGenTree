import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin, map, of, switchMap } from 'rxjs';
import {
  CreatePersonPayload,
  PersonRecord,
  PersonRelationRecord,
  PersonSearchMatch,
  PersonService,
  UpdatePersonPayload
} from '../../../../core/services/person';
import { CreateRelationshipPayload, RelationshipService } from '../../../../core/services/relationship';

type EditableRelationType = CreateRelationshipPayload['relationType'];

@Component({
  selector: 'app-person-edit-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './person-edit-page.component.html',
  styleUrl: './person-edit-page.component.scss'
})
export class PersonEditPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  private readonly personService = inject(PersonService);
  private readonly relationshipService = inject(RelationshipService);
  private lookupDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private lookupRequestVersion = 0;

  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly isSavingExistingRelation = signal(false);
  protected readonly isSavingNewRelation = signal(false);
  protected readonly removingRelationId = signal<string | null>(null);
  protected readonly pageError = signal('');
  protected readonly saveFeedback = signal('');
  protected readonly relationFeedback = signal('');
  protected readonly relationError = signal('');
  protected readonly existingLookupError = signal('');
  protected readonly existingLookupResults = signal<PersonSearchMatch[]>([]);
  protected readonly selectedPerson = signal<PersonRecord | null>(null);
  protected readonly relations = signal<PersonRelationRecord[]>([]);

  protected readonly relationOptions: Array<{ value: EditableRelationType; label: string; helper: string }> = [
    { value: 'CHILD', label: 'Pai ou mae', helper: 'A pessoa encontrada sera vinculada como pai ou mae deste perfil.' },
    { value: 'PARENT', label: 'Filho', helper: 'A pessoa encontrada sera vinculada como filho deste perfil.' },
    { value: 'SPOUSE', label: 'Conjuge', helper: 'A pessoa encontrada sera vinculada como conjuge deste perfil.' },
    { value: 'SIBLING', label: 'Irmao ou irma', helper: 'A pessoa encontrada sera vinculada como irmao ou irma deste perfil.' }
  ];

  protected readonly personForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required],
    sobrenome: [''],
    dataNascimento: [''],
    dataObito: [''],
    sexo: [''],
    observacoes: ['']
  });

  protected readonly existingRelationForm = this.formBuilder.nonNullable.group({
    relationType: ['CHILD' as EditableRelationType, Validators.required],
    query: ['']
  });

  protected readonly newRelationForm = this.formBuilder.nonNullable.group({
    relationType: ['PARENT' as EditableRelationType, Validators.required],
    nome: ['', Validators.required],
    sobrenome: [''],
    dataNascimento: [''],
    dataObito: [''],
    sexo: [''],
    observacoes: ['']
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

  protected readonly siblingRelations = computed(() =>
    this.relations().filter((relation) => relation.relationType === 'SIBLING')
  );

  ngOnInit(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    const personId = rawId ? Number.parseInt(rawId, 10) : Number.NaN;

    if (Number.isNaN(personId)) {
      this.isLoading.set(false);
      this.pageError.set('ID da pessoa invalido para edicao.');
      return;
    }

    this.loadPerson(personId);
  }

  protected hasPersonError(controlName: keyof typeof this.personForm.controls, errorCode: string): boolean {
    const control = this.personForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected hasNewRelationError(controlName: keyof typeof this.newRelationForm.controls, errorCode: string): boolean {
    const control = this.newRelationForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected savePerson(): void {
    this.saveFeedback.set('');
    this.pageError.set('');

    if (this.personForm.invalid) {
      this.personForm.markAllAsTouched();
      return;
    }

    const person = this.selectedPerson();
    if (!person) {
      this.pageError.set('Nenhuma pessoa foi carregada para edicao.');
      return;
    }

    let payload: UpdatePersonPayload;

    try {
      payload = this.buildUpdatePayload();
    } catch (error) {
      this.pageError.set(error instanceof Error ? error.message : 'Nao foi possivel validar os dados informados.');
      return;
    }

    this.isSaving.set(true);

    this.personService
      .updatePerson(person.id, payload)
      .pipe(finalize(() => this.isSaving.set(false)))
      .subscribe({
        next: (updatedPerson) => {
          this.selectedPerson.set(updatedPerson);
          this.applyPersonToForm(updatedPerson);
          this.saveFeedback.set('Dados da pessoa atualizados com sucesso.');
        },
        error: (error: unknown) => {
          this.pageError.set(this.resolveHttpError(error, 'Nao foi possivel salvar as alteracoes da pessoa.'));
        }
      });
  }

  protected updateExistingRelationQuery(value: string): void {
    this.existingRelationForm.controls.query.setValue(value);
    this.scheduleExistingLookup(value);
  }

  protected addExistingRelation(person: PersonSearchMatch): void {
    const selectedPerson = this.selectedPerson();

    if (!selectedPerson) {
      this.relationError.set('Perfil principal nao carregado.');
      return;
    }

    if (Number(selectedPerson.id) === Number(person.id)) {
      this.relationError.set('Nao e possivel criar uma relacao da pessoa com ela mesma.');
      return;
    }

    this.relationError.set('');
    this.relationFeedback.set('');
    this.isSavingExistingRelation.set(true);

    this.relationshipService
      .createRelationship({
        personId: Number(selectedPerson.id),
        relatedPersonId: Number(person.id),
        relationType: this.existingRelationForm.controls.relationType.value
      })
      .pipe(
        switchMap(() => this.reloadRelationsOnly(Number(selectedPerson.id))),
        finalize(() => this.isSavingExistingRelation.set(false))
      )
      .subscribe({
        next: () => {
          this.relationFeedback.set(`Relacao com ${this.getFullName(person)} atualizada com sucesso.`);
          this.existingRelationForm.controls.query.setValue('');
          this.existingLookupResults.set([]);
        },
        error: (error: unknown) => {
          this.relationError.set(this.resolveHttpError(error, 'Nao foi possivel vincular a pessoa encontrada.'));
        }
      });
  }

  protected addNewRelation(): void {
    const selectedPerson = this.selectedPerson();

    if (!selectedPerson) {
      this.relationError.set('Perfil principal nao carregado.');
      return;
    }

    this.relationError.set('');
    this.relationFeedback.set('');

    if (this.newRelationForm.invalid) {
      this.newRelationForm.markAllAsTouched();
      return;
    }

    let payload: CreatePersonPayload;

    try {
      payload = this.buildNewRelationPersonPayload();
    } catch (error) {
      this.relationError.set(error instanceof Error ? error.message : 'Nao foi possivel validar o novo parente.');
      return;
    }

    this.isSavingNewRelation.set(true);

    this.personService
      .createPerson(payload)
      .pipe(
        switchMap((createdPerson) =>
          this.relationshipService.createRelationship({
            personId: Number(selectedPerson.id),
            relatedPersonId: Number(createdPerson.id),
            relationType: this.newRelationForm.controls.relationType.value
          }).pipe(map(() => createdPerson))
        ),
        switchMap((createdPerson) =>
          forkJoin({
            createdPerson: of(createdPerson),
            relations: this.personService.getPersonRelations(Number(selectedPerson.id))
          })
        ),
        finalize(() => this.isSavingNewRelation.set(false))
      )
      .subscribe({
        next: ({ createdPerson, relations }) => {
          this.relations.set(relations);
          this.relationFeedback.set(`Novo cadastro criado e vinculado: ${this.getFullName(createdPerson)}.`);
          this.newRelationForm.reset({
            relationType: this.newRelationForm.controls.relationType.value,
            nome: '',
            sobrenome: '',
            dataNascimento: '',
            dataObito: '',
            sexo: '',
            observacoes: ''
          });
        },
        error: (error: unknown) => {
          this.relationError.set(this.resolveHttpError(error, 'Nao foi possivel criar e vincular o novo parente.'));
        }
      });
  }

  protected removeRelation(relation: PersonRelationRecord): void {
    this.relationError.set('');
    this.relationFeedback.set('');
    this.removingRelationId.set(relation.id);

    this.relationshipService
      .deleteRelationship(relation.id)
      .pipe(
        switchMap(() => this.reloadRelationsOnly(Number(this.selectedPerson()?.id))),
        finalize(() => this.removingRelationId.set(null))
      )
      .subscribe({
        next: () => {
          this.relationFeedback.set(`Relacao com ${this.getFullName(relation)} removida com sucesso.`);
        },
        error: (error: unknown) => {
          this.relationError.set(this.resolveHttpError(error, 'Nao foi possivel remover a relacao.'));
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

  protected selectedExistingRelationLabel(): string {
    const option = this.relationOptions.find(
      (relationOption) => relationOption.value === this.existingRelationForm.controls.relationType.value
    );

    return option?.helper ?? '';
  }

  protected selectedNewRelationLabel(): string {
    const option = this.relationOptions.find(
      (relationOption) => relationOption.value === this.newRelationForm.controls.relationType.value
    );

    return option?.helper ?? '';
  }

  private loadPerson(personId: number): void {
    this.isLoading.set(true);
    this.pageError.set('');

    forkJoin({
      person: this.personService.getPersonById(personId),
      relations: this.personService.getPersonRelations(personId)
    })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: ({ person, relations }) => {
          this.selectedPerson.set(person);
          this.relations.set(relations);
          this.applyPersonToForm(person);
        },
        error: (error: unknown) => {
          this.pageError.set(this.resolveHttpError(error, 'Nao foi possivel carregar os dados da pessoa.'));
        }
      });
  }

  private reloadRelationsOnly(personId: number): ReturnType<PersonService['getPersonRelations']> {
    return this.personService.getPersonRelations(personId).pipe(
      map((relations) => {
        this.relations.set(relations);
        return relations;
      })
    );
  }

  private applyPersonToForm(person: PersonRecord): void {
    this.personForm.reset({
      nome: person.nome,
      sobrenome: person.sobrenome ?? '',
      dataNascimento: this.toDateInputValue(person.data_nascimento),
      dataObito: this.toDateInputValue(person.data_obito),
      sexo: person.sexo ?? '',
      observacoes: person.observacoes ?? ''
    });
  }

  private buildUpdatePayload(): UpdatePersonPayload {
    const data = this.personForm.getRawValue();
    const nome = data.nome.trim();

    if (!nome) {
      throw new Error('Informe o nome da pessoa.');
    }

    return {
      nome,
      sobrenome: data.sobrenome.trim() || null,
      sexo: data.sexo || null,
      data_nascimento: this.buildIsoDate(data.dataNascimento, 'Data de nascimento'),
      data_obito: this.buildIsoDate(data.dataObito, 'Data de obito'),
      observacoes: data.observacoes.trim() || null
    };
  }

  private buildNewRelationPersonPayload(): CreatePersonPayload {
    const data = this.newRelationForm.getRawValue();
    const nome = data.nome.trim();

    if (!nome) {
      throw new Error('Informe o nome do novo parente.');
    }

    return {
      nome,
      sobrenome: data.sobrenome.trim() || null,
      sexo: data.sexo || null,
      data_nascimento: this.buildIsoDate(data.dataNascimento, 'Data de nascimento do novo parente'),
      data_obito: this.buildIsoDate(data.dataObito, 'Data de obito do novo parente'),
      observacoes: data.observacoes.trim() || null
    };
  }

  private buildIsoDate(value: string, label: string): string | null {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return null;
    }

    const match = trimmedValue.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      throw new Error(`${label}: data invalida.`);
    }

    const [, year, month, day] = match;
    const parsedDay = Number(day);
    const parsedMonth = Number(month);
    const parsedYear = Number(year);
    const candidate = new Date(parsedYear, parsedMonth - 1, parsedDay);

    if (
      candidate.getFullYear() !== parsedYear ||
      candidate.getMonth() !== parsedMonth - 1 ||
      candidate.getDate() !== parsedDay
    ) {
      throw new Error(`${label}: data invalida.`);
    }

    return trimmedValue;
  }

  private toDateInputValue(date: string | null): string {
    if (!date) {
      return '';
    }

    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
  }

  private scheduleExistingLookup(query: string): void {
    if (this.lookupDebounceTimer) {
      clearTimeout(this.lookupDebounceTimer);
    }

    const trimmedQuery = query.trim();

    if (trimmedQuery.length < 2) {
      this.lookupRequestVersion += 1;
      this.existingLookupError.set('');
      this.existingLookupResults.set([]);
      return;
    }

    const requestVersion = this.lookupRequestVersion + 1;
    this.lookupRequestVersion = requestVersion;
    this.existingLookupError.set('');

    this.lookupDebounceTimer = setTimeout(() => {
      this.personService.searchPeople(trimmedQuery, 12).subscribe({
        next: (results) => {
          if (this.lookupRequestVersion !== requestVersion) {
            return;
          }

          const selectedPersonId = Number(this.selectedPerson()?.id);
          this.existingLookupResults.set(results.filter((person) => Number(person.id) !== selectedPersonId));
        },
        error: () => {
          if (this.lookupRequestVersion !== requestVersion) {
            return;
          }

          this.existingLookupResults.set([]);
          this.existingLookupError.set('Nao foi possivel pesquisar pessoas existentes para vinculo.');
        }
      });
    }, 300);
  }

  private resolveHttpError(error: unknown, fallbackMessage: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }

    return fallbackMessage;
  }
}
