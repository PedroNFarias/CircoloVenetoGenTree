import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, map, of, switchMap, throwError } from 'rxjs';
import { CreatePersonPayload, PersonRecord, PersonSearchMatch, PersonService } from '../../../../core/services/person';
import { RelationshipService } from '../../../../core/services/relationship';

type LookupContext = 'search' | 'titular' | 'conjuge' | 'relation';
type LookupModalTarget = 'both' | 'titular' | 'conjuge' | 'relation';

@Component({
  selector: 'app-person-registration-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './person-registration-page.component.html',
  styleUrl: './person-registration-page.component.scss'
})
export class PersonRegistrationPageComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly personService = inject(PersonService);
  private readonly relationshipService = inject(RelationshipService);

  protected readonly isSubmitting = signal(false);
  protected readonly isSubmittingChild = signal(false);
  protected readonly isLoadingPeople = signal(false);
  protected readonly submitError = signal('');
  protected readonly submitSuccess = signal('');
  protected readonly childSubmitError = signal('');
  protected readonly childSubmitSuccess = signal('');
  protected readonly relationSubmitError = signal('');
  protected readonly relationSubmitSuccess = signal('');
  protected readonly peopleLookupError = signal('');
  protected readonly childRegistrationOpen = signal(false);
  protected readonly parentRegistrationLocked = signal(false);
  protected readonly currentChildNumber = signal(1);
  protected readonly coupleSummary = signal('');
  protected readonly titularId = signal<number | string | null>(null);
  protected readonly conjugeId = signal<number | string | null>(null);
  protected readonly titularNomeCompleto = signal('');
  protected readonly conjugeNomeCompleto = signal('');
  protected readonly childrenRegistered = signal<PersonRecord[]>([]);
  protected readonly selectedExistingTitular = signal<PersonRecord | null>(null);
  protected readonly selectedExistingConjuge = signal<PersonRecord | null>(null);
  protected readonly searchMode = signal<'register' | 'search'>('register');
  protected readonly searchQuery = signal('');
  protected readonly titularNomeBusca = signal('');
  protected readonly titularSobrenomeBusca = signal('');
  protected readonly conjugeNomeBusca = signal('');
  protected readonly conjugeSobrenomeBusca = signal('');
  protected readonly relationSearchQuery = signal('');
  protected readonly searchResults = signal<PersonSearchMatch[]>([]);
  protected readonly titularSuggestions = signal<PersonSearchMatch[]>([]);
  protected readonly conjugeSuggestions = signal<PersonSearchMatch[]>([]);
  protected readonly relationSuggestions = signal<PersonSearchMatch[]>([]);
  protected readonly selectedRelationPerson = signal<PersonRecord | null>(null);
  protected readonly linkedExistingChildren = signal<PersonRecord[]>([]);
  protected readonly visibleSearchResults = computed(() => this.searchResults().slice(0, 6));
  protected readonly visibleTitularSuggestions = computed(() => this.titularSuggestions().slice(0, 6));
  protected readonly visibleConjugeSuggestions = computed(() => this.conjugeSuggestions().slice(0, 6));
  protected readonly visibleRelationSuggestions = computed(() => this.relationSuggestions().slice(0, 6));
  protected readonly lookupModalOpen = signal(false);
  protected readonly lookupModalTitle = signal('');
  protected readonly lookupModalTarget = signal<LookupModalTarget>('both');
  protected readonly lookupModalResults = signal<PersonSearchMatch[]>([]);
  private readonly lookupDebounceTimers: Partial<Record<LookupContext, ReturnType<typeof setTimeout>>> = {};
  private readonly lookupRequestVersion: Record<LookupContext, number> = {
    search: 0,
    titular: 0,
    conjuge: 0,
    relation: 0
  };

  protected readonly cadastroForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required],
    sobrenome: ['', Validators.required],
    dataNascimento: [''],
    cidadeNascimento: [''],
    dataObito: [''],
    livroFonte: [''],
    dataCasamento: [''],
    cidadeCasamento: [''],
    dataImigracao: [''],
    sexo: [''],
    observacoes: [''],
    conjugeNome: [''],
    conjugeSobrenome: [''],
    conjugeDataNascimento: [''],
    conjugeCidadeNascimento: [''],
    conjugeDataObito: [''],
    conjugeDataImigracao: [''],
    conjugeDataCasamento: [''],
    conjugeCidadeCasamento: [''],
    conjugeLivroFonte: [''],
    conjugeSexo: [''],
    conjugeObservacoes: ['']
  });

  protected readonly filhoForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required],
    sobrenome: [''],
    dataNascimento: [''],
    cidadeNascimento: [''],
    dataObito: [''],
    sexo: [''],
    observacoes: ['']
  });

  ngOnInit(): void {
  }

  protected hasError(controlName: keyof typeof this.cadastroForm.controls, errorCode: string): boolean {
    const control = this.cadastroForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected hasChildError(controlName: keyof typeof this.filhoForm.controls, errorCode: string): boolean {
    const control = this.filhoForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected setSearchMode(mode: 'register' | 'search'): void {
    this.searchMode.set(mode);
  }

  protected updateSearchQuery(value: string): void {
    this.searchQuery.set(value);
    this.schedulePeopleLookup('search', value);
  }

  protected updateTitularLookup(clearSelection = true): void {
    this.titularNomeBusca.set(this.cadastroForm.controls.nome.value.trim());
    this.titularSobrenomeBusca.set(this.cadastroForm.controls.sobrenome.value.trim());
    this.schedulePeopleLookup('titular', this.joinNameParts(this.titularNomeBusca(), this.titularSobrenomeBusca()));
    if (clearSelection) {
      this.clearSelectedExistingPerson('titular');
    }
  }

  protected updateConjugeLookup(clearSelection = true): void {
    this.conjugeNomeBusca.set(this.cadastroForm.controls.conjugeNome.value.trim());
    this.conjugeSobrenomeBusca.set(this.cadastroForm.controls.conjugeSobrenome.value.trim());
    this.schedulePeopleLookup('conjuge', this.joinNameParts(this.conjugeNomeBusca(), this.conjugeSobrenomeBusca()));
    if (clearSelection) {
      this.clearSelectedExistingPerson('conjuge');
    }
  }

  protected updateRelationLookup(value: string): void {
    this.relationSearchQuery.set(value);
    this.selectedRelationPerson.set(null);
    this.schedulePeopleLookup('relation', value);
  }

  protected useFoundPerson(person: PersonRecord, target: 'titular' | 'conjuge' | 'relation'): void {
    this.searchMode.set('register');
    this.closeLookupModal();

    if (target === 'relation') {
      this.selectedRelationPerson.set(person);
      this.relationSearchQuery.set(this.getPersonDisplayName(person));
      this.relationSuggestions.set([]);
      return;
    }

    if (target === 'titular') {
      this.selectedExistingTitular.set(person);
      this.cadastroForm.patchValue({
        nome: person.nome,
        sobrenome: person.sobrenome ?? '',
        dataNascimento: this.toDateInputValue(person.data_nascimento),
        dataObito: this.toDateInputValue(person.data_obito),
        sexo: person.sexo ?? '',
        observacoes: person.observacoes ?? ''
      });
      this.updateTitularLookup(false);
      this.disableTitularFields();
      return;
    }

    this.selectedExistingConjuge.set(person);
    this.cadastroForm.patchValue({
      conjugeNome: person.nome,
      conjugeSobrenome: person.sobrenome ?? '',
      conjugeDataNascimento: this.toDateInputValue(person.data_nascimento),
      conjugeDataObito: this.toDateInputValue(person.data_obito),
      conjugeSexo: person.sexo ?? '',
      conjugeObservacoes: person.observacoes ?? ''
    });
    this.updateConjugeLookup(false);
    this.disableConjugeFields();
  }

  protected clearSelectedExistingPerson(target: 'titular' | 'conjuge'): void {
    if (target === 'titular') {
      this.selectedExistingTitular.set(null);
      this.enableTitularFields();
      return;
    }

    this.selectedExistingConjuge.set(null);
    this.enableConjugeFields();
  }

  protected openLookupModal(title: string, target: LookupModalTarget, results: PersonSearchMatch[]): void {
    this.lookupModalTitle.set(title);
    this.lookupModalTarget.set(target);
    this.lookupModalResults.set(results);
    this.lookupModalOpen.set(true);
  }

  protected closeLookupModal(): void {
    this.lookupModalOpen.set(false);
  }

  protected clearSelectedRelationPerson(resetMessages = true): void {
    this.selectedRelationPerson.set(null);
    this.relationSearchQuery.set('');
    this.relationSuggestions.set([]);
    if (resetMessages) {
      this.relationSubmitError.set('');
      this.relationSubmitSuccess.set('');
    }
  }

  protected preencherDadosTeste(): void {
    if (this.parentRegistrationLocked()) {
      return;
    }

    this.cadastroForm.patchValue({
      nome: 'Giovanni',
      sobrenome: 'Bianchi',
      dataNascimento: '1882-03-14',
      cidadeNascimento: 'Treviso',
      dataObito: '1954-09-22',
      livroFonte: 'Registro Paroquial Volume 7',
      dataCasamento: '1908-06-18',
      cidadeCasamento: 'Bento Goncalves',
      dataImigracao: '1901-11-03',
      sexo: 'M',
      observacoes: 'Dados preenchidos automaticamente para teste do fluxo.',
      conjugeNome: 'Maria',
      conjugeSobrenome: 'Rossi',
      conjugeDataNascimento: '1887-12-09',
      conjugeCidadeNascimento: 'Vicenza',
      conjugeDataObito: '1961-08-11',
      conjugeDataImigracao: '1904-02-17',
      conjugeDataCasamento: '1908-06-18',
      conjugeCidadeCasamento: 'Bento Goncalves',
      conjugeLivroFonte: 'Livro de Casamentos 1908',
      conjugeSexo: 'F',
      conjugeObservacoes: 'Conjuge preenchido automaticamente para teste.'
    });
    this.updateTitularLookup(false);
    this.updateConjugeLookup(false);
  }

  protected preencherDadosTesteFilho(): void {
    this.filhoForm.patchValue({
      nome: `Antonio ${this.currentChildNumber()}`,
      sobrenome: 'Bianchi',
      dataNascimento: '1910-04-07',
      cidadeNascimento: 'Bento Goncalves',
      dataObito: '',
      sexo: 'M',
      observacoes: 'Filho preenchido automaticamente para teste.'
    });
  }

  protected salvarCadastro(): void {
    this.submitError.set('');
    this.submitSuccess.set('');
    this.childSubmitError.set('');
    this.childSubmitSuccess.set('');
    this.relationSubmitError.set('');
    this.relationSubmitSuccess.set('');
    this.childRegistrationOpen.set(false);

    if (this.cadastroForm.invalid) {
      this.cadastroForm.markAllAsTouched();
      return;
    }

    let titularPayload: CreatePersonPayload | null;
    let conjugePayload: CreatePersonPayload | null;

    try {
      titularPayload = this.selectedExistingTitular() ? null : this.buildPersonPayload(false);
      conjugePayload = this.selectedExistingConjuge() ? null : this.buildPersonPayload(true);
    } catch (error) {
      this.submitError.set(error instanceof Error ? error.message : 'Dados invalidos no formulario.');
      return;
    }

    const titularExistente = this.selectedExistingTitular();
    const conjugeExistente = this.selectedExistingConjuge();
    const temConjugeNoFormulario =
      conjugeExistente !== null ||
      this.cadastroForm.controls.conjugeNome.value.trim().length > 0 ||
      this.cadastroForm.controls.conjugeSobrenome.value.trim().length > 0;

    if (titularExistente && conjugeExistente && titularExistente.id === conjugeExistente.id) {
      this.submitError.set('Titular e conjuge nao podem ser a mesma pessoa cadastrada.');
      return;
    }

    this.isSubmitting.set(true);

    const titularRequest = titularExistente ? of(titularExistente) : this.personService.createPerson(titularPayload as CreatePersonPayload);
    const conjugeRequest = !temConjugeNoFormulario
      ? of(null)
      : conjugeExistente
        ? of(conjugeExistente)
        : this.personService.createPerson(conjugePayload as CreatePersonPayload);

    forkJoin({ titular: titularRequest, conjuge: conjugeRequest })
      .pipe(
        switchMap(({ titular, conjuge }) => {
          if (!conjuge) {
            return of({ titular, conjuge: null as number | string | null });
          }

          if (titular.id === conjuge.id) {
            return throwError(() => new Error('Titular e conjuge nao podem ser a mesma pessoa cadastrada.'));
          }

          return this.relationshipService
            .createRelationship({
              personId: Number(titular.id),
              relatedPersonId: Number(conjuge.id),
              relationType: 'SPOUSE'
            })
            .pipe(map(() => ({ titular, conjuge: conjuge.id })));
        }),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: ({ titular, conjuge }) => {
          const titularNome = this.composeFullName(titular.nome, titular.sobrenome);
          const conjugeNome = conjugePayload
            ? this.composeFullName(conjugePayload.nome, conjugePayload.sobrenome ?? null)
            : conjugeExistente
              ? this.composeFullName(conjugeExistente.nome, conjugeExistente.sobrenome)
            : '';

          this.titularId.set(titular.id);
          this.conjugeId.set(conjuge);
          this.titularNomeCompleto.set(titularNome);
          this.conjugeNomeCompleto.set(conjugeNome);
          this.childrenRegistered.set([]);
          this.linkedExistingChildren.set([]);
          this.currentChildNumber.set(1);
          this.filhoForm.reset();
          this.childRegistrationOpen.set(true);
          this.coupleSummary.set(
            conjuge
              ? `Casal cadastrado: ${titularNome} e ${conjugeNome}. Agora voce pode registrar os filhos abaixo.`
              : `Pessoa cadastrada: ${titularNome}. Agora voce pode registrar parentes abaixo.`
          );
          this.submitSuccess.set(
            conjuge
              ? `Cadastro concluido com sucesso. IDs: titular ${titular.id} e conjuge ${conjuge}.`
              : `Cadastro concluido com sucesso. ID do titular: ${titular.id}.`
          );
          this.parentRegistrationLocked.set(true);
          this.cadastroForm.disable();
        },
        error: (error: unknown) => {
          const message =
            error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
              ? error.error.message
              : 'Nao foi possivel salvar o cadastro. Verifique o backend e tente novamente.';

          this.submitError.set(message);
        }
      });
  }

  protected iniciarNovoCadastro(): void {
    this.parentRegistrationLocked.set(false);
    this.childRegistrationOpen.set(false);
    this.submitError.set('');
    this.submitSuccess.set('');
    this.childSubmitError.set('');
    this.childSubmitSuccess.set('');
    this.relationSubmitError.set('');
    this.relationSubmitSuccess.set('');
    this.coupleSummary.set('');
    this.currentChildNumber.set(1);
    this.titularId.set(null);
    this.conjugeId.set(null);
    this.titularNomeCompleto.set('');
    this.conjugeNomeCompleto.set('');
    this.childrenRegistered.set([]);
    this.linkedExistingChildren.set([]);
          this.cadastroForm.enable();
          this.cadastroForm.reset();
          this.filhoForm.reset();
          this.selectedExistingTitular.set(null);
          this.selectedExistingConjuge.set(null);
          this.titularNomeBusca.set('');
          this.titularSobrenomeBusca.set('');
          this.conjugeNomeBusca.set('');
    this.conjugeSobrenomeBusca.set('');
    this.titularSuggestions.set([]);
    this.conjugeSuggestions.set([]);
    this.clearSelectedRelationPerson();
    this.enableTitularFields();
    this.enableConjugeFields();
  }

  protected vincularFilhoExistente(): void {
    this.relationSubmitError.set('');
    this.relationSubmitSuccess.set('');
    this.childSubmitError.set('');
    this.childSubmitSuccess.set('');

    const relatedPerson = this.selectedRelationPerson();
    if (!relatedPerson) {
      this.relationSubmitError.set('Pesquise e selecione um filho ou filha ja cadastrado.');
      return;
    }

    const titularId = this.titularId() === null ? null : Number(this.titularId());
    if (titularId === null) {
      this.relationSubmitError.set('Salve o titular antes de vincular filhos.');
      return;
    }

    if (Number(relatedPerson.id) === titularId || Number(relatedPerson.id) === Number(this.conjugeId())) {
      this.relationSubmitError.set('Nao e permitido relacionar uma pessoa com ela mesma.');
      return;
    }

    const requests = [
      this.relationshipService.createRelationship({
        personId: titularId,
        relatedPersonId: Number(relatedPerson.id),
        relationType: 'PARENT'
      })
    ];

    if (this.conjugeId() !== null) {
      requests.push(
        this.relationshipService.createRelationship({
          personId: Number(this.conjugeId()),
          relatedPersonId: Number(relatedPerson.id),
          relationType: 'PARENT'
        })
      );
    }

    this.isSubmittingChild.set(true);

    forkJoin(requests)
      .pipe(finalize(() => this.isSubmittingChild.set(false)))
      .subscribe({
        next: () => {
          this.linkedExistingChildren.update((children) => [...children, relatedPerson]);
          this.relationSubmitSuccess.set(
            `${this.getPersonDisplayName(relatedPerson)} foi vinculado como filho/filha.`
          );
          this.clearSelectedRelationPerson(false);
        },
        error: (error: unknown) => {
          const message =
            error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
              ? error.error.message
              : 'Nao foi possivel criar a relacao. Verifique o backend e tente novamente.';

          this.relationSubmitError.set(message);
        }
      });
  }

  protected salvarFilho(): void {
    this.childSubmitError.set('');
    this.childSubmitSuccess.set('');

    if (this.filhoForm.invalid) {
      this.filhoForm.markAllAsTouched();
      return;
    }

    let payload: CreatePersonPayload;

    try {
      payload = this.buildChildPayload();
    } catch (error) {
      this.childSubmitError.set(error instanceof Error ? error.message : 'Dados invalidos no formulario do filho.');
      return;
    }

    this.isSubmittingChild.set(true);

    this.personService
      .createPerson(payload)
      .pipe(
        switchMap((child) => {
          const parentRelations = [
            this.relationshipService.createRelationship({
              personId: Number(this.titularId()),
              relatedPersonId: Number(child.id),
              relationType: 'PARENT'
            })
          ];

          if (this.conjugeId() !== null) {
            parentRelations.push(
              this.relationshipService.createRelationship({
                personId: Number(this.conjugeId()),
                relatedPersonId: Number(child.id),
                relationType: 'PARENT'
              })
            );
          }

          return forkJoin(parentRelations).pipe(map(() => child));
        }),
        finalize(() => this.isSubmittingChild.set(false))
      )
      .subscribe({
        next: (child) => {
          this.childrenRegistered.update((children) => [...children, child]);
          this.childSubmitSuccess.set(
            `${this.currentChildNumberLabel()} cadastrado com sucesso. ID: ${child.id}. O proximo formulario ja esta liberado abaixo.`
          );
          this.currentChildNumber.update((value) => value + 1);
          this.filhoForm.reset();
        },
        error: (error: unknown) => {
          const message =
            error instanceof HttpErrorResponse && typeof error.error?.message === 'string'
              ? error.error.message
              : 'Nao foi possivel salvar o filho. Verifique o backend e tente novamente.';

          this.childSubmitError.set(message);
        }
      });
  }

  private buildPersonPayload(isConjuge: false): CreatePersonPayload;
  private buildPersonPayload(isConjuge: true): CreatePersonPayload | null;
  private buildPersonPayload(isConjuge: boolean): CreatePersonPayload | null {
    const data = this.cadastroForm.getRawValue();

    const nome = isConjuge ? data.conjugeNome.trim() : data.nome.trim();
    const sobrenome = isConjuge ? data.conjugeSobrenome.trim() : data.sobrenome.trim();

    if (isConjuge && !nome && !sobrenome) {
      return null;
    }

    if (!nome) {
      throw new Error(isConjuge ? 'Informe o nome do conjuge.' : 'Informe o nome do titular.');
    }

    const nascimento = this.buildIsoDate(
      isConjuge ? data.conjugeDataNascimento : data.dataNascimento,
      isConjuge ? 'Data de nascimento do conjuge' : 'Data de nascimento'
    );

    const obito = this.buildIsoDate(
      isConjuge ? data.conjugeDataObito : data.dataObito,
      isConjuge ? 'Data de obito do conjuge' : 'Data de obito'
    );

    const imigracao = this.buildIsoDate(
      isConjuge ? data.conjugeDataImigracao : data.dataImigracao,
      isConjuge ? 'Data de imigracao do conjuge' : 'Data de imigracao'
    );

    const casamento = this.buildIsoDate(
      isConjuge ? data.conjugeDataCasamento : data.dataCasamento,
      isConjuge ? 'Data de casamento do conjuge' : 'Data de casamento'
    );

    const observacaoPrincipal = isConjuge ? data.conjugeObservacoes : data.observacoes;

    const observacoesExtras = [
      this.formatExtra('Cidade de nascimento', isConjuge ? data.conjugeCidadeNascimento : data.cidadeNascimento),
      this.formatExtra('Cidade de casamento', isConjuge ? data.conjugeCidadeCasamento : data.cidadeCasamento),
      this.formatExtra('Livro fonte', isConjuge ? data.conjugeLivroFonte : data.livroFonte),
      this.formatExtra('Data de imigracao', imigracao),
      this.formatExtra('Data de casamento', casamento)
    ].filter((item): item is string => item !== null);

    const observacoes = [observacaoPrincipal.trim(), ...observacoesExtras]
      .filter((item) => item.length > 0)
      .join(' | ');

    return {
      nome,
      sobrenome: sobrenome || null,
      sexo: (isConjuge ? data.conjugeSexo : data.sexo) || null,
      data_nascimento: nascimento,
      data_obito: obito,
      observacoes: observacoes || null
    };
  }

  private buildChildPayload(): CreatePersonPayload {
    const data = this.filhoForm.getRawValue();
    const nome = data.nome.trim();

    if (!nome) {
      throw new Error('Informe o nome do filho.');
    }

    const nascimento = this.buildIsoDate(
      data.dataNascimento,
      'Data de nascimento do filho'
    );

    const obito = this.buildIsoDate(data.dataObito, 'Data de obito do filho');

    const observacoesExtras = [
      this.formatExtra('Cidade de nascimento', data.cidadeNascimento),
      this.formatExtra('Pai ou mae cadastrado', this.titularNomeCompleto()),
      this.formatExtra('Conjuge relacionado', this.conjugeNomeCompleto())
    ].filter((item): item is string => item !== null);

    const observacoes = [data.observacoes.trim(), ...observacoesExtras]
      .filter((item) => item.length > 0)
      .join(' | ');

    return {
      nome,
      sobrenome: data.sobrenome.trim() || null,
      sexo: data.sexo || null,
      data_nascimento: nascimento,
      data_obito: obito,
      observacoes: observacoes || null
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

  private formatExtra(label: string, value: string | null): string | null {
    if (!value || value.trim().length === 0) {
      return null;
    }

    return `${label}: ${value.trim()}`;
  }

  private composeFullName(nome: string, sobrenome: string | null): string {
    return [nome.trim(), sobrenome?.trim() ?? ''].filter((item) => item.length > 0).join(' ');
  }

  private currentChildNumberLabel(): string {
    return `Filho ${this.currentChildNumber()}`;
  }

  protected getPersonDisplayName(person: Pick<PersonRecord, 'nome' | 'sobrenome'>): string {
    return [person.nome, person.sobrenome ?? ''].filter((item) => item.trim().length > 0).join(' ');
  }

  protected formatLookupDate(date: string | null): string {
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

  private toDateInputValue(date: string | null): string {
    if (!date) {
      return '';
    }

    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    return match ? match[1] : '';
  }

  private disableTitularFields(): void {
    this.cadastroForm.controls.nome.disable();
    this.cadastroForm.controls.sobrenome.disable();
    this.cadastroForm.controls.dataNascimento.disable();
    this.cadastroForm.controls.cidadeNascimento.disable();
    this.cadastroForm.controls.dataObito.disable();
    this.cadastroForm.controls.livroFonte.disable();
    this.cadastroForm.controls.dataCasamento.disable();
    this.cadastroForm.controls.cidadeCasamento.disable();
    this.cadastroForm.controls.dataImigracao.disable();
    this.cadastroForm.controls.sexo.disable();
    this.cadastroForm.controls.observacoes.disable();
  }

  private enableTitularFields(): void {
    if (this.parentRegistrationLocked()) {
      return;
    }

    this.cadastroForm.controls.nome.enable();
    this.cadastroForm.controls.sobrenome.enable();
    this.cadastroForm.controls.dataNascimento.enable();
    this.cadastroForm.controls.cidadeNascimento.enable();
    this.cadastroForm.controls.dataObito.enable();
    this.cadastroForm.controls.livroFonte.enable();
    this.cadastroForm.controls.dataCasamento.enable();
    this.cadastroForm.controls.cidadeCasamento.enable();
    this.cadastroForm.controls.dataImigracao.enable();
    this.cadastroForm.controls.sexo.enable();
    this.cadastroForm.controls.observacoes.enable();
  }

  private disableConjugeFields(): void {
    this.cadastroForm.controls.conjugeNome.disable();
    this.cadastroForm.controls.conjugeSobrenome.disable();
    this.cadastroForm.controls.conjugeDataNascimento.disable();
    this.cadastroForm.controls.conjugeCidadeNascimento.disable();
    this.cadastroForm.controls.conjugeDataObito.disable();
    this.cadastroForm.controls.conjugeDataImigracao.disable();
    this.cadastroForm.controls.conjugeDataCasamento.disable();
    this.cadastroForm.controls.conjugeCidadeCasamento.disable();
    this.cadastroForm.controls.conjugeLivroFonte.disable();
    this.cadastroForm.controls.conjugeSexo.disable();
    this.cadastroForm.controls.conjugeObservacoes.disable();
  }

  private enableConjugeFields(): void {
    if (this.parentRegistrationLocked()) {
      return;
    }

    this.cadastroForm.controls.conjugeNome.enable();
    this.cadastroForm.controls.conjugeSobrenome.enable();
    this.cadastroForm.controls.conjugeDataNascimento.enable();
    this.cadastroForm.controls.conjugeCidadeNascimento.enable();
    this.cadastroForm.controls.conjugeDataObito.enable();
    this.cadastroForm.controls.conjugeDataImigracao.enable();
    this.cadastroForm.controls.conjugeDataCasamento.enable();
    this.cadastroForm.controls.conjugeCidadeCasamento.enable();
    this.cadastroForm.controls.conjugeLivroFonte.enable();
    this.cadastroForm.controls.conjugeSexo.enable();
    this.cadastroForm.controls.conjugeObservacoes.enable();
  }

  private schedulePeopleLookup(context: LookupContext, query: string): void {
    const trimmedQuery = query.trim();
    const currentTimer = this.lookupDebounceTimers[context];
    if (currentTimer) {
      clearTimeout(currentTimer);
    }

    if (trimmedQuery.length < 2) {
      this.lookupRequestVersion[context] += 1;
      this.setLookupResults(context, []);
      if (context === 'search') {
        this.isLoadingPeople.set(false);
      }
      return;
    }

    this.lookupDebounceTimers[context] = setTimeout(() => {
      this.runPeopleLookup(context, trimmedQuery);
    }, 300);
  }

  private joinNameParts(nome: string, sobrenome: string): string {
    return [nome.trim(), sobrenome.trim()].filter((item) => item.length > 0).join(' ');
  }

  private runPeopleLookup(context: LookupContext, query: string): void {
    const requestVersion = this.lookupRequestVersion[context] + 1;
    this.lookupRequestVersion[context] = requestVersion;

    if (context === 'search') {
      this.isLoadingPeople.set(true);
      this.peopleLookupError.set('');
    }

    this.personService
      .searchPeople(query, 100)
      .pipe(
        finalize(() => {
          if (context === 'search' && this.lookupRequestVersion[context] === requestVersion) {
            this.isLoadingPeople.set(false);
          }
        })
      )
      .subscribe({
        next: (people) => {
          if (this.lookupRequestVersion[context] !== requestVersion) {
            return;
          }

          this.setLookupResults(context, people);
        },
        error: () => {
          if (this.lookupRequestVersion[context] !== requestVersion) {
            return;
          }

          this.setLookupResults(context, []);
          if (context === 'search') {
            this.peopleLookupError.set('Nao foi possivel pesquisar pessoas cadastradas.');
          }
        }
      });
  }

  private setLookupResults(context: LookupContext, results: PersonSearchMatch[]): void {
    if (context === 'search') {
      this.searchResults.set(results);
      return;
    }

    if (context === 'titular') {
      this.titularSuggestions.set(results);
      return;
    }

    if (context === 'relation') {
      this.relationSuggestions.set(results);
      return;
    }

    this.conjugeSuggestions.set(results);
  }
}
