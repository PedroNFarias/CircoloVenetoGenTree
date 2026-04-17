import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, map, of, switchMap } from 'rxjs';
import { CreatePersonPayload, PersonService } from '../../../../core/services/person';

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

  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal('');
  protected readonly submitSuccess = signal('');

  protected readonly cadastroForm = this.formBuilder.nonNullable.group({
    nome: ['', Validators.required],
    sobrenome: ['', Validators.required],
    nascimentoDia: ['', Validators.pattern(/^\d{2}$/)],
    nascimentoMes: ['', Validators.pattern(/^\d{2}$/)],
    nascimentoAno: ['', Validators.pattern(/^\d{4}$/)],
    cidadeNascimento: [''],
    obitoDia: ['', Validators.pattern(/^\d{2}$/)],
    obitoMes: ['', Validators.pattern(/^\d{2}$/)],
    obitoAno: ['', Validators.pattern(/^\d{4}$/)],
    livroFonte: [''],
    casamentoDia: ['', Validators.pattern(/^\d{2}$/)],
    casamentoMes: ['', Validators.pattern(/^\d{2}$/)],
    casamentoAno: ['', Validators.pattern(/^\d{4}$/)],
    cidadeCasamento: [''],
    imigracaoDia: ['', Validators.pattern(/^\d{2}$/)],
    imigracaoMes: ['', Validators.pattern(/^\d{2}$/)],
    imigracaoAno: ['', Validators.pattern(/^\d{4}$/)],
    sexo: [''],
    observacoes: [''],
    conjugeNome: [''],
    conjugeSobrenome: [''],
    conjugeNascimentoDia: ['', Validators.pattern(/^\d{2}$/)],
    conjugeNascimentoMes: ['', Validators.pattern(/^\d{2}$/)],
    conjugeNascimentoAno: ['', Validators.pattern(/^\d{4}$/)],
    conjugeCidadeNascimento: [''],
    conjugeObitoDia: ['', Validators.pattern(/^\d{2}$/)],
    conjugeObitoMes: ['', Validators.pattern(/^\d{2}$/)],
    conjugeObitoAno: ['', Validators.pattern(/^\d{4}$/)],
    conjugeImigracaoDia: ['', Validators.pattern(/^\d{2}$/)],
    conjugeImigracaoMes: ['', Validators.pattern(/^\d{2}$/)],
    conjugeImigracaoAno: ['', Validators.pattern(/^\d{4}$/)],
    conjugeCasamentoDia: ['', Validators.pattern(/^\d{2}$/)],
    conjugeCasamentoMes: ['', Validators.pattern(/^\d{2}$/)],
    conjugeCasamentoAno: ['', Validators.pattern(/^\d{4}$/)],
    conjugeCidadeCasamento: [''],
    conjugeLivroFonte: [''],
    conjugeSexo: [''],
    conjugeObservacoes: ['']
  });

  protected hasError(controlName: keyof typeof this.cadastroForm.controls, errorCode: string): boolean {
    const control = this.cadastroForm.controls[controlName];
    return control.touched && control.hasError(errorCode);
  }

  protected salvarCadastro(): void {
    this.submitError.set('');
    this.submitSuccess.set('');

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
            .pipe(map((conjuge) => ({ titular, conjuge: conjuge.id })));
        }),
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: ({ titular, conjuge }) => {
          this.submitSuccess.set(
            conjuge
              ? `Cadastro concluido com sucesso. IDs: titular ${titular.id} e conjuge ${conjuge}.`
              : `Cadastro concluido com sucesso. ID do titular: ${titular.id}.`
          );
          this.cadastroForm.reset();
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
      isConjuge ? data.conjugeNascimentoDia : data.nascimentoDia,
      isConjuge ? data.conjugeNascimentoMes : data.nascimentoMes,
      isConjuge ? data.conjugeNascimentoAno : data.nascimentoAno,
      isConjuge ? 'Data de nascimento do conjuge' : 'Data de nascimento'
    );

    const obito = this.buildIsoDate(
      isConjuge ? data.conjugeObitoDia : data.obitoDia,
      isConjuge ? data.conjugeObitoMes : data.obitoMes,
      isConjuge ? data.conjugeObitoAno : data.obitoAno,
      isConjuge ? 'Data de obito do conjuge' : 'Data de obito'
    );

    const imigracao = this.buildIsoDate(
      isConjuge ? data.conjugeImigracaoDia : data.imigracaoDia,
      isConjuge ? data.conjugeImigracaoMes : data.imigracaoMes,
      isConjuge ? data.conjugeImigracaoAno : data.imigracaoAno,
      isConjuge ? 'Data de imigracao do conjuge' : 'Data de imigracao'
    );

    const casamento = this.buildIsoDate(
      isConjuge ? data.conjugeCasamentoDia : data.casamentoDia,
      isConjuge ? data.conjugeCasamentoMes : data.casamentoMes,
      isConjuge ? data.conjugeCasamentoAno : data.casamentoAno,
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

  private buildIsoDate(dia: string, mes: string, ano: string, label: string): string | null {
    const d = dia.trim();
    const m = mes.trim();
    const y = ano.trim();

    if (!d && !m && !y) {
      return null;
    }

    if (!d || !m || !y) {
      throw new Error(`${label}: preencha dia, mes e ano.`);
    }

    const parsedDay = Number(d);
    const parsedMonth = Number(m);
    const parsedYear = Number(y);

    const candidate = new Date(parsedYear, parsedMonth - 1, parsedDay);

    if (
      Number.isNaN(parsedDay) ||
      Number.isNaN(parsedMonth) ||
      Number.isNaN(parsedYear) ||
      candidate.getFullYear() !== parsedYear ||
      candidate.getMonth() !== parsedMonth - 1 ||
      candidate.getDate() !== parsedDay
    ) {
      throw new Error(`${label}: data invalida.`);
    }

    return `${y}-${m}-${d}`;
  }

  private formatExtra(label: string, value: string | null): string | null {
    if (!value || value.trim().length === 0) {
      return null;
    }

    return `${label}: ${value.trim()}`;
  }
}
