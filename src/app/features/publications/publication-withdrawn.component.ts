import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Download,
  FileCheck2,
  FileSpreadsheet,
  History,
  LucideAngularModule,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
  X
} from 'lucide-angular';
import { apiErrorMessage } from '../../shared/api-error';
import { saveBlob } from '../../shared/download';
import { UserIdentityService } from '../../core/services/user-identity.service';
import { PublicationWithdrawnApiService } from './publication-withdrawn-api.service';
import { WithdrawnPreview, WithdrawnRecord } from './publication-withdrawn.models';

@Component({
  selector: 'app-publication-withdrawn',
  standalone: true,
  imports: [DatePipe, RouterLink, LucideAngularModule],
  templateUrl: './publication-withdrawn.component.html',
  styleUrl: './publication-withdrawn.component.scss'
})
export class PublicationWithdrawnComponent implements OnInit {
  private readonly api = inject(PublicationWithdrawnApiService);
  private readonly identity = inject(UserIdentityService);

  readonly icons = {
    ArrowLeft, Ban, CheckCircle2, Download, FileCheck2, FileSpreadsheet, History,
    RefreshCw, ShieldAlert, Trash2, Upload, X
  };

  readonly file = signal<File | null>(null);
  readonly preview = signal<WithdrawnPreview | null>(null);
  readonly checking = signal(false);
  readonly downloading = signal(false);
  readonly withdrawing = signal(false);
  readonly saved = signal(false);
  readonly confirmOpen = signal(false);
  readonly error = signal('');
  readonly toast = signal('');
  readonly historyLoading = signal(true);
  readonly history = signal<WithdrawnRecord[]>([]);
  readonly historyTotal = signal(0);
  readonly historyPages = signal(0);
  readonly historyPage = signal(1);
  readonly actorName = signal('');

  readonly matchedRows = computed(() => (this.preview()?.rows ?? []).filter(row => row.targetId > 0));
  readonly excludedCount = computed(() => Number(this.preview()?.ignoredCount ?? 0));
  readonly token = computed(() => this.preview()?.importToken || '');
  readonly canWithdraw = computed(() =>
    !!this.token() && this.matchedRows().length > 0 && !this.checking() && !this.withdrawing() && !this.saved()
  );

  ngOnInit(): void {
    if (!this.identity.ensureUserNameOrLogout()) return;
    this.actorName.set(this.identity.currentUserName());
    this.loadHistory();
  }

  openPicker(input: HTMLInputElement) {
    input.value = '';
    input.click();
  }

  choose(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.[0]) this.setFile(input.files[0]);
  }

  drop(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer?.files[0]) this.setFile(event.dataTransfer.files[0]);
  }

  setFile(file: File) {
    if (!/\.xlsx$/i.test(file.name)) {
      this.notify('Please choose an Excel file in .xlsx format.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      this.notify('The Excel file cannot be larger than 50 MB.');
      return;
    }
    this.file.set(file);
    this.preview.set(null);
    this.saved.set(false);
    this.error.set('');
  }

  removeFile(event?: Event) {
    event?.stopPropagation();
    this.file.set(null);
    this.preview.set(null);
    this.saved.set(false);
    this.error.set('');
  }

  checkExcel() {
    const file = this.file();
    if (!file || this.checking()) return;

    this.checking.set(true);
    this.saved.set(false);
    this.error.set('');
    this.api.preview(file).subscribe({
      next: value => {
        this.preview.set({ ...value, rows: value.rows ?? [] });
        this.checking.set(false);
        const count = (value.rows ?? []).filter(row => row.targetId > 0).length;
        this.notify(count
          ? `${count} ${count === 1 ? 'title is' : 'titles are'} ready to withdraw.`
          : 'No eligible publication titles matched the uploaded file.');
      },
      error: error => {
        this.checking.set(false);
        this.preview.set(null);
        this.error.set(apiErrorMessage(error, 'The withdrawal spreadsheet could not be checked.'));
      }
    });
  }

  downloadTemplate() {
    if (this.downloading()) return;
    this.downloading.set(true);
    this.api.template().subscribe({
      next: blob => {
        this.downloading.set(false);
        saveBlob(blob, 'UploadWithdrawnPublisherTitles.xlsx');
        this.notify('Withdrawal template downloaded successfully.');
      },
      error: error => {
        this.downloading.set(false);
        this.notify(apiErrorMessage(error, 'Withdrawal template could not be downloaded.'));
      }
    });
  }

  askWithdrawAll() {
    if (this.canWithdraw()) this.confirmOpen.set(true);
  }

  cancelWithdraw() {
    if (!this.withdrawing()) this.confirmOpen.set(false);
  }

  confirmWithdrawAll() {
    const token = this.token();
    if (!token || !this.canWithdraw()) return;

    this.withdrawing.set(true);
    this.error.set('');
    this.api.commit(token).subscribe({
      next: result => {
        const updatedCount = Number(result?.withdrawnCount) || 0;
        this.withdrawing.set(false);
        this.confirmOpen.set(false);
        this.saved.set(true);
        this.preview.update(value => value ? {
          ...value,
          rows: value.rows
        } : value);
        this.notify(`${updatedCount} ${updatedCount === 1 ? 'title was' : 'titles were'} withdrawn successfully.`);
        this.historyPage.set(1);
        this.loadHistory();
      },
      error: error => {
        this.withdrawing.set(false);
        this.confirmOpen.set(false);
        this.error.set(apiErrorMessage(error, 'The matched titles could not be withdrawn.'));
      }
    });
  }

  loadHistory() {
    this.historyLoading.set(true);
    this.api.records(this.historyPage(), 100).subscribe({
      next: result => {
        this.history.set(result?.items ?? []);
        this.historyTotal.set(result?.totalCount ?? 0);
        this.historyPages.set(result?.totalPages ?? 0);
        this.historyLoading.set(false);
      },
      error: () => {
        this.history.set([]);
        this.historyTotal.set(0);
        this.historyPages.set(0);
        this.historyLoading.set(false);
      }
    });
  }

  previousPage() {
    if (this.historyPage() <= 1) return;
    this.historyPage.update(page => page - 1);
    this.loadHistory();
  }

  nextPage() {
    if (this.historyPage() >= this.historyPages()) return;
    this.historyPage.update(page => page + 1);
    this.loadHistory();
  }

  formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  notify(message: string) {
    this.toast.set(message);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
