import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserIdentityService } from '../../core/services/user-identity.service';
import {
  WithdrawnCommitResponse,
  WithdrawnPreview,
  WithdrawnRecordResult
} from './publication-withdrawn.models';

@Injectable({ providedIn: 'root' })
export class PublicationWithdrawnApiService {
  private readonly http = inject(HttpClient);
  private readonly identity = inject(UserIdentityService);
  private readonly base = `${environment.apiUrl}/publication-titles/withdrawn`;

  preview(file: File): Observable<WithdrawnPreview> {
    const form = new FormData();
    form.append('file', file);
    form.append('uploadedBy', this.identity.requireUserName());
    return this.http.post<WithdrawnPreview>(`${this.base}/import/preview`, form);
  }

  commit(importToken: string): Observable<WithdrawnCommitResponse> {
    return this.http.post<WithdrawnCommitResponse>(`${this.base}/import/commit`, {
      importToken,
      withdrawnBy: this.identity.requireUserName()
    });
  }

  records(page = 1, pageSize = 100): Observable<WithdrawnRecordResult> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http.get<WithdrawnRecordResult>(this.base, { params });
  }

  template(): Observable<Blob> {
    return this.http.get(`${this.base}/template`, { responseType: 'blob' });
  }
}
