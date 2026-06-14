import { Routes } from '@angular/router';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page.component';
import { MainMenuPageComponent } from './features/navigation/pages/main-menu-page/main-menu-page.component';
import { PersonRegistrationPageComponent } from './features/people/pages/person-registration-page/person-registration-page.component';
import { PeopleDirectoryPageComponent } from './features/people/pages/people-directory-page/people-directory-page.component';
import { VisualizerTreeComponent } from './features/VisualizerTree/VisualizerTree.component';

export const routes: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'menu'
    },
    {
        path: 'menu',
        component: MainMenuPageComponent
    },
    {
        path: 'login',
        component: LoginPageComponent
    },
    {
        path: 'cadastro-pessoas',
        component: PersonRegistrationPageComponent
    },
    {
        path: 'consulta-pessoas',
        component: PeopleDirectoryPageComponent
    },
    {
        path: 'visualizer-tree',
        component: VisualizerTreeComponent
    },
    {
        path: 'relatorio-familias',
        loadComponent: () =>
            import('./features/people/pages/family-text-report-page/family-text-report-page.component')
                .then((module) => module.FamilyTextReportPageComponent)
    },
    {
        path: '**',
        redirectTo: 'menu'
    }
];
