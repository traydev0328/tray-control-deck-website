/** 문서·변경 기록·개인정보 페이지가 공유하는 콘텐츠 블록 타입. */

export type Tone = 'info' | 'warn' | 'ok';

export type Block =
  | { k: 'p'; text: string }
  | { k: 'ul'; items: string[] }
  | { k: 'ol'; items: string[] }
  | { k: 'h3'; text: string }
  | { k: 'h4'; text: string }
  | { k: 'code'; text: string; title?: string }
  | { k: 'table'; head: string[]; rows: string[][]; caption?: string }
  | { k: 'note'; tone?: Tone; title?: string; text: string }
  | { k: 'links'; items: { label: string; href: string; note?: string }[] };

export interface Section {
  id: string;
  title: string;
  summary?: string;
  blocks: Block[];
}

export interface DocPage {
  title: string;
  lead: string;
  updated: string;
  sections: Section[];
}
