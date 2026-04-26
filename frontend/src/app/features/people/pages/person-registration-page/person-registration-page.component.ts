import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin, map, of, switchMap } from 'rxjs';
import { CreatePersonPayload, PersonRecord, PersonService } from '../../../../core/services/person';
import { RelationshipService } from '../../../../core/services/relationship';

@Component({
  selector: 'app-person-registration-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './person-registration-page.component.html',
  styleUrl: './person-registration-page.component.scss'
})
export class PersonRegistrationPageComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly personService = inject(PersonService);
  private readonly relationshipService = inject(RelationshipService);

  protected readonly isSubmitting = signal(false);
  protected readonly isSubmittingChild = signal(false);
  protected readonly submitError = signal('');
  protected readonly submitSuccess = signal('');
  protected readonly childSubmitError = signal('');
  protected readonly childSubmitSuccess = signal('');
  protected readonly childRegistrationOpen = signal(false);
  protected readonly parentRegistrationLocked = signal(false);
  protected readonly currentChildNumber = signal(1);
  protected readonly coupleSummary = signal('');
  protected readonly titularId = signal<number | string | null>(null);
  protected readonly conjugeId = signal<number | string | null>(null);
  protected readonly titularNomeCompleto = signal('');
  protected readonly conjugeNomeCompleto = signal('');
  protected readonly childrenRegistered = signal<PersonRecord[]>([]);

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

  protected hasError(controlName: keyof typeof this.cadastroForm.controls, errorCode: string): boolean {
    const control = this.cadastroForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected hasChildError(controlName: keyof typeof this.filhoForm.controls, errorCode: string): boolean {
    const control = this.filhoForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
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
    this.childRegistrationOpen.set(false);

    if (this.cadastroForm.invalid) {
      this.cadastroForm.markAllAsTouched();
      return;
    }

    let titularPayload: CreatePersonPayload;
    let conjugePayload: CreatePersonPayload | null;

    try {
      titularPayload = this.buildPersonPayload(false);
      conjugePayload = this.buildPersonPayload(true);
    } catch (error) {
      this.submitError.set(error instanceof Error ? error.message : 'Dados invalidos no formulario.');
      return;
    }

    this.isSubmitting.set(true);

    this.personService
      .createPerson(titularPayload)
      .pipe(
        switchMap((titular) => {
          if (!conjugePayload) {
            return of({ titular, conjuge: null as string | null });
          }

          return this.personService
            .createPerson(conjugePayload)
            .pipe(
              switchMap((conjuge) =>
                this.relationshipService
                  .createRelationship({
                    personId: Number(titular.id),
                    relatedPersonId: Number(conjuge.id),
                    relationType: 'SPOUSE'
                  })
                  .pipe(map(() => ({ titular, conjuge: conjuge.id })))
              )
            );
        }),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: ({ titular, conjuge }) => {
          const titularNome = this.composeFullName(titular.nome, titular.sobrenome);
          const conjugeNome = conjugePayload
            ? this.composeFullName(conjugePayload.nome, conjugePayload.sobrenome ?? null)
            : '';

          this.titularId.set(titular.id);
          this.conjugeId.set(conjuge);
          this.titularNomeCompleto.set(titularNome);
          this.conjugeNomeCompleto.set(conjugeNome);
          this.childrenRegistered.set([]);
          this.currentChildNumber.set(1);
          this.filhoForm.reset();
          this.childRegistrationOpen.set(true);
          this.coupleSummary.set(
            conjuge
              ? `Casal cadastrado: ${titularNome} e ${conjugeNome}. Agora voce pode registrar os filhos abaixo.`
              : `Pessoa cadastrada: ${titularNome}. Agora voce pode registrar os filhos abaixo.`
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
    this.coupleSummary.set('');
    this.currentChildNumber.set(1);
    this.titularId.set(null);
    this.conjugeId.set(null);
    this.titularNomeCompleto.set('');
    this.conjugeNomeCompleto.set('');
    this.childrenRegistered.set([]);
    this.cadastroForm.enable();
    this.cadastroForm.reset();
    this.filhoForm.reset();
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
}
