export interface WithdrawnPreviewRow {
  rowNumber: number;
  targetId: number;
  paperId: string;
  uploadedTitle: string;
  currentTitle: string;
  lotNumber: string;
  codeReference: string;
  titleYear: string;
}

export interface WithdrawnPreview {
  fileName: string;
  totalRows: number;
  matchedCount: number;
  ignoredCount: number;
  rows: WithdrawnPreviewRow[];
  importToken: string;
}

export interface WithdrawnCommitResponse {
  withdrawnCount: number;
}

export interface WithdrawnRecord {
  id: number;
  rowNumber: number;
  lotNumber: string;
  paperId: string;
  codeReference: string;
  title: string;
  titleYear: string;
  status: string;
  referenceTitle: string;
  createdBy: string;
  createdOn: string | null;
  updatedTitle?: string | null;
  updatedReferenceTitle?: string | null;
  updatedTitleBy?: string | null;
  withdrawnBy?: string | null;
  withdrawnOn?: string | null;
}

export interface WithdrawnRecordResult {
  items: WithdrawnRecord[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
