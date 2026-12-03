import { LocaleCode } from '../types/builder';

export const STUDIO_COPY: Record<
  LocaleCode,
  {
    elements: string;
    layers: string;
    tokens: string;
    pages: string;
    props: string;
    styles: string;
    interact: string;
    varsCode: string;
    preview: string;
    design: string;
    exportBtn: string;
    undo: string;
    redo: string;
    searchLibrary: string;
    saveComponent: string;
    emptyCanvas: string;
    selectHint: string;
  }
> = {
  en: {
    elements: 'Elements',
    layers: 'Layers',
    tokens: 'Tokens',
    pages: 'Pages',
    props: 'Props',
    styles: 'Styles',
    interact: 'Interact',
    varsCode: 'Vars & Code',
    preview: 'Preview',
    design: 'Design',
    exportBtn: 'Export',
    undo: 'Undo',
    redo: 'Redo',
    searchLibrary: 'Search elements, patterns, or components...',
    saveComponent: 'Save as Component',
    emptyCanvas: 'Canvas is empty. Add an element from the library.',
    selectHint: 'Select any element on the canvas or in the layer tree to customize.',
  },
  ar: {
    elements: 'العناصر',
    layers: 'الطبقات',
    tokens: 'الرموز',
    pages: 'الصفحات',
    props: 'الخصائص',
    styles: 'التنسيق',
    interact: 'التفاعل',
    varsCode: 'المتغيرات والكود',
    preview: 'معاينة',
    design: 'تصميم',
    exportBtn: 'تصدير',
    undo: 'تراجع',
    redo: 'إعادة',
    searchLibrary: 'ابحث عن عناصر أو مكونات...',
    saveComponent: 'حفظ كمكوّن',
    emptyCanvas: 'مساحة العمل فارغة. أضف عنصراً من المكتبة.',
    selectHint: 'اختر أي عنصر لتخصيص خصائصه وتنسيقه.',
  },
};
