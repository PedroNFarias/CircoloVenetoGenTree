import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

type MenuItem = {
  tag: string;
  title: string;
  description: string;
  path: string;
};

@Component({
  selector: 'app-main-menu-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './main-menu-page.component.html',
  styleUrl: './main-menu-page.component.scss'
})
export class MainMenuPageComponent {
  protected readonly menuItems: MenuItem[] = [
    {
      tag: 'Acesso',
      title: 'Login',
      description: 'Entre com seu usuario para continuar o trabalho de cadastramento.',
      path: '/login'
    },
    {
      tag: 'Cadastro',
      title: 'Cadastrar Pessoas',
      description: 'Registre casal, filhos e dados genealogicos em um fluxo continuo.',
      path: '/cadastro-pessoas'
    },
    {
      tag: 'Consulta',
      title: 'Consultar Pessoas',
      description: 'Busque pessoas ja cadastradas e visualize pais, filhos e conjuge.',
      path: '/consulta-pessoas'
    },
    {
      tag: 'Arvore',
      title: 'Visualizar Arvore',
      description: 'Abra a visualizacao genealogica em arvore para explorar os vinculos familiares.',
      path: '/visualizer-tree'
    },
    {
      tag: 'Relatorio',
      title: 'Relatorio Textual',
      description: 'Gere uma versao tabulada da familia em HTML ou PDF para impressao.',
      path: '/relatorio-familias'
    }
  ];
}
