import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-main-menu-page',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './main-menu-page.component.html',
  styleUrl: './main-menu-page.component.scss'
})
export class MainMenuPageComponent {}
