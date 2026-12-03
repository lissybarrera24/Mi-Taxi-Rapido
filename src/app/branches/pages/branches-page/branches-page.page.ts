import { Component } from '@angular/core';
import { IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
  selector: 'app-branches-page',
  standalone: true,
  templateUrl: './branches-page.page.html',
  styleUrls: ['./branches-page.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent],
})
export class BranchesPage {}