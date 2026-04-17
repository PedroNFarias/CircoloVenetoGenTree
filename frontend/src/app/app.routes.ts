import { Routes } from '@angular/router';
import { LoginPageComponent } from './features/auth/pages/login-page/login-page.component';
import { PersonRegistrationPageComponent } from './features/people/pages/person-registration-page/person-registration-page.component';

export const routes: Routes = [
	{
		path: '',
		pathMatch: 'full',
		redirectTo: 'login'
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
		path: '**',
		redirectTo: 'login'
	}
];
