import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/services/auth';

type AppMenuItem = {
  tag: string;
  title: string;
  path: string;
};

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly currentUrl = signal(this.router.url);
  protected readonly showAppMenu = computed(() => {
    const url = this.currentUrl();
    return this.authService.isAuthenticated() && !url.startsWith('/login');
  });

  protected readonly menuItems: AppMenuItem[] = [
    {
      tag: 'Inicio',
      title: 'Menu Inicial',
      path: '/menu'
    },
    {
      tag: 'Acesso',
      title: 'Login',
      path: '/login'
    },
    {
      tag: 'Cadastro',
      title: 'Cadastrar Pessoas',
      path: '/cadastro-pessoas'
    },
    {
      tag: 'Consulta',
      title: 'Consultar Pessoas',
      path: '/consulta-pessoas'
    },
    {
      tag: 'Arvore',
      title: 'Visualizar Arvore',
      path: '/visualizer-tree'
    },
    {
      tag: 'Relatorio',
      title: 'Relatorio Textual',
      path: '/relatorio-familias'
    }
  ];

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.currentUrl.set(event.urlAfterRedirects));
  }
}
