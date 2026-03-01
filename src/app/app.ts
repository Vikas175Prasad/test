import { Component, signal, ChangeDetectorRef, ViewChild } from '@angular/core';
// import { RouterOutlet } from '@angular/router'; // not used
import { FormGroup, FormsModule, FormControl } from '@angular/forms';
import { CommonModule } from '@angular/common';
import axios from 'axios';
import { ReactiveFormsModule } from '@angular/forms';
import { FormlyFieldConfig, FormlyModule, FieldType, FORMLY_CONFIG } from '@ngx-formly/core';
import { Subject } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { FormlyBootstrapModule } from '@ngx-formly/bootstrap';
// Angular Material modules
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatOptionModule } from '@angular/material/core';
// CDK virtual scrolling for performance
import { ScrollingModule, CdkVirtualScrollViewport } from '@angular/cdk/scrolling';

// custom Formly field type for material select with embedded search
@Component({
  standalone: true,
  selector: 'formly-field-mat-select-search',
  imports: [CommonModule, ReactiveFormsModule, FormsModule, FormlyModule, MatFormFieldModule, MatSelectModule, MatInputModule, MatOptionModule, ScrollingModule],
  template: `
    <mat-form-field appearance="fill" class="select-field">
      <mat-label>{{ to.label }}</mat-label>
      <mat-select [formControl]="fc" [formlyAttributes]="field" panelClass="search-panel">
        <div class="mat-select-search-wrapper" (click)="$event.stopPropagation()">
          <mat-form-field class="mat-select-search-field" subscriptSizing="dynamic">
            <mat-label>Search...</mat-label>
            <input
              matInput
              [(ngModel)]="searchTerm"
              (ngModelChange)="onSearch($event)"
              placeholder="Type to filter..."
              class="mat-select-search-input"
              (keydown)="$event.stopPropagation()"
              (keyup)="$event.stopPropagation()"
            />
          </mat-form-field>
        </div>
        <cdk-virtual-scroll-viewport itemSize="48" class="viewport">
          <mat-option *cdkVirtualFor="let option of filteredOptions" [value]="option.value">
            {{ option.label }}
          </mat-option>
        </cdk-virtual-scroll-viewport>
        <mat-option disabled *ngIf="filteredOptions.length === 0" class="no-results">
          No records found
        </mat-option>
      </mat-select>
    </mat-form-field>
  `
})
export class FormlyFieldMatSelectSearch extends FieldType {
  searchTerm = '';
  filteredOptions: any[] = [];
  private searchSubject = new Subject<string>();
  @ViewChild(CdkVirtualScrollViewport) viewport?: CdkVirtualScrollViewport;

  constructor(private cd: ChangeDetectorRef) {
    super();
    // debounce search input to reduce filtering cost
    this.searchSubject.pipe(debounceTime(200)).subscribe(term => this.applyFilter(term));
  }
  // typed reference to the underlying FormControl for template binding
  get fc(): FormControl {
    return this.formControl as FormControl;
  }

  ngOnInit() {
    this.filteredOptions = (this.to.options as any[]) || [];
  }

  onSearch(term: string) {
    this.searchSubject.next(term);
  }

  private applyFilter(term: string) {
    const t = (term || '').toLowerCase();
    const opts = (this.to.options as any[]) || [];
    this.filteredOptions = t
      ? opts.filter((item: any) =>
          item.label.toLowerCase().includes(t) ||
          item.value.toString().includes(t)
        )
      : opts;

    if (t && this.formControl.value) {
      const exists = this.filteredOptions.some(o => o.value === this.formControl.value);
      if (!exists) {
        this.formControl.setValue(null);
      }
    }

    // ensure Angular runs change detection so overlay updates immediately
    this.cd.detectChanges();
    // refresh virtual viewport to recalculate rendered range
    setTimeout(() => this.viewport?.checkViewportSize(), 0);
  }
}
@Component({
  selector: 'app-root',
  imports: [
    FormsModule,
    CommonModule,
    ReactiveFormsModule,
    FormlyModule,
    FormlyBootstrapModule,
    MatSelectModule,
    MatFormFieldModule,
    MatInputModule,
    MatOptionModule,
    FormlyFieldMatSelectSearch,
  ],
  // no providers needed here; configuration handled globally
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('test');
  birthday: string = '';
  savedData: { birthday: string } | null = null;
  
  // Generate 40k records for dropdown
  dropdownOptions = this.generateRecords(40000);

  private generateRecords(count: number) {
    const records = [];
    for (let i = 1; i <= count; i++) {
      records.push({
        id: i,
        label: `Record ${i} - Item ${i * 2}`,
        value: i
      });
    }
    return records;
  }

  constructor() {
    // no runtime registration required; handled in FormlyModule.forRoot
  }


  async save() {
    try {
      const birthdayDate = new Date(this.birthday);
      const utcBirthday = birthdayDate.toISOString();
      
      const response = await axios.post('http://localhost:8088/api/birthday', {
        birthdate: utcBirthday
      });
      
      this.savedData = {
        birthday: this.birthday
      };
      console.log('Birthday saved successfully:', response.data);
    } catch (error) {
      console.error('Error saving birthday:', error);
    }
  }

  form = new FormGroup({});
  model = { email: 'email@gmail.com', selectedRecord: null };
  fields: FormlyFieldConfig[] = [
    {
      key: 'email',
      type: 'input',
      templateOptions: {
        label: 'Email address',
        placeholder: 'Enter email',
        required: true,
      }
    },
    {
      key: 'selectedRecord',
      type: 'mat-select-search',
      templateOptions: {
        label: 'Select Record',
        placeholder: 'Choose a record...',
        required: true,
        options: this.dropdownOptions,
      }
    }
  ];

  onSubmit(model: any) {
    console.log('Form submitted:', model);
  }
}
