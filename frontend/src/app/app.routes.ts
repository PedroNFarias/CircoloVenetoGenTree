import { Routes } from '@angular/router';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page.component';
import { MainMenuPageComponent } from './features/navigation/pages/main-menu-page/main-menu-page.component';
import { PersonRegistrationPageComponent } from './features/people/pages/person-registration-page/person-registration-page.component';
import { PeopleDirectoryPageComponent } from './features/people/pages/people-directory-page/people-directory-page.component';
import { VisualizerTreeComponent } from './features/VisualizerTree/VisualizerTree.component';
import { authGuard } from './core/services/auth.guard';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'menu'
    },
    {
        path: 'menu',
        canActivate: [authGuard],
        component: MainMenuPageComponent
    },
    {
        path: 'login',
        component: LoginPageComponent
    },
    {
        path: 'cadastro-pessoas',
        canActivate: [authGuard],
        component: PersonRegistrationPageComponent
    },
    {
        path: 'consulta-pessoas',
        canActivate: [authGuard],
        component: PeopleDirectoryPageComponent
    },
    {
        path: 'edicao-pessoas/:id',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./features/people/pages/person-edit-page/person-edit-page.component')
                .then((module) => module.PersonEditPageComponent)
    },
    {
        path: 'visualizer-tree',
        canActivate: [authGuard],
        component: VisualizerTreeComponent
    },
    {
        path: 'relatorio-familias',
        canActivate: [authGuard],
        loadComponent: () =>
            import('./features/people/pages/family-text-report-page/family-text-report-page.component')
                .then((module) => module.FamilyTextReportPageComponent)
    },
    {
        path: '**',
        redirectTo: 'menu'
    }
];
