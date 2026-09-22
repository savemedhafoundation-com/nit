export interface EbookSummary {
  _id: string;
  title: string;
  author?: string;
  description?: string;
  category?: string;
  tags?: string[];
  coverBlobUrl?: string;
  pdfSizeBytes: number;
  mimeType?: string;
  isPublished: boolean;
  status: string;
  publicationDate?: string | null;
  publishedAt?: string | null;
  allowDownload: boolean;
  assetUrlsExpireAt?: string;
}

export interface Ebook extends EbookSummary {
  pdfBlobUrl: string;
  pdfDownloadUrl?: string;
}

export interface EbookList {
  data: EbookSummary[];
  pagination: { page: number; limit: number; total: number; pages: number };
  categories: string[];
  assetUrlsExpireAt?: string;
}
