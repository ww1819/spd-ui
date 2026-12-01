/** 源单被下游单据引用状态（与后端 StkIoBill.docRefStatus 一致） */
export const DOC_REF_STATUS = {
  NONE: 'NONE',
  PARTIAL: 'PARTIAL',
  FULL: 'FULL'
}

export const DOC_REF_STATUS_OPTIONS = [
  { value: 'NONE', label: '未引用' },
  { value: 'PARTIAL', label: '部分引用' },
  { value: 'FULL', label: '全部引用' }
]

/** 与后端 HcDocBillRefType 对齐：选择窗须传对应通道，避免出库/退货状态串扰 */
export const DOC_REF_TYPE = {
  RK_TO_CK: 'RK_TO_CK',
  CK_TO_TK: 'CK_TO_TK',
  TK_TO_CK: 'TK_TO_CK',
  TK_TO_TH: 'TK_TO_TH',
  RK_TO_TH: 'RK_TO_TH'
}

/** 引用单据选择窗统一 Sheet（与仓库申请 ckRefSheet / 库存单 params.docRefSheet 对齐） */
export const DOC_REF_SHEET = {
  NONE: 'none',
  PARTIAL: 'partial',
  FULL: 'full',
  LINE_VOID: 'lineVoid',
  WHOLE_VOID: 'wholeVoid',
  ALL: 'all'
}

export const DOC_REF_SHEET_DEFAULT = DOC_REF_SHEET.NONE

/** 仅查阅、禁止确定带入的页签 */
export const DOC_REF_SHEET_VIEW_ONLY = [DOC_REF_SHEET.FULL, DOC_REF_SHEET.WHOLE_VOID]

export function isDocRefSheetViewOnly(sheet) {
  return DOC_REF_SHEET_VIEW_ONLY.indexOf(sheet) >= 0
}

export function docRefStatusLabel(status) {
  const o = DOC_REF_STATUS_OPTIONS.find(x => x.value === status)
  return o ? o.label : '—'
}

export function docRefStatusTagType(status) {
  if (status === 'NONE') return 'info'
  if (status === 'PARTIAL') return 'warning'
  if (status === 'FULL') return 'success'
  return ''
}
