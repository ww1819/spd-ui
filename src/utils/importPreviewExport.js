/**
 * xlsx-js-style 随前端打包，内网环境无需访问外网 CDN
 */
import * as XLSX from 'xlsx-js-style'

/**
 * 兼容旧调用（已无 CDN 加载，直接 resolve）
 * @deprecated 请直接使用 exportPreviewRowsToXlsx
 */
export function loadXlsxScript() {
  return Promise.resolve()
}

/**
 * @param {Array<Object>} previewRows 行数据，首行对象的 key 作为表头
 * @param {string} fileName 文件名
 * @param {Object} [extra]
 * @param {Object} [extra.summaryRow] 合计行：与表头同 key；在数据行之后追加一行
 * @param {string} [extra.sheetName] 工作表名称，默认「解析结果」
 * @param {string} [extra.sheetTopTitle] 首行大标题（跨列合并），在表头行之上
 */
export function exportPreviewRowsToXlsx(previewRows, fileName, extra = {}) {
  if (!previewRows || !previewRows.length) {
    return
  }
  // 忽略以 _ 开头的内部字段（如 _errorColumns）
  const headers = Object.keys(previewRows[0]).filter((h) => h && String(h).charAt(0) !== '_')
  const topTitle = extra && extra.sheetTopTitle && String(extra.sheetTopTitle).trim()
    ? String(extra.sheetTopTitle).trim()
    : ''

  const aoa = [headers]
  previewRows.forEach((row) => {
    aoa.push(headers.map((h) => (row[h] !== undefined && row[h] !== null ? row[h] : '')))
  })
  const summaryRow = extra && extra.summaryRow
  if (summaryRow && typeof summaryRow === 'object') {
    aoa.push(headers.map((h) => (summaryRow[h] !== undefined && summaryRow[h] !== null ? summaryRow[h] : '')))
  }

  if (topTitle) {
    const titleRow = [topTitle]
    for (let c = 1; c < headers.length; c++) {
      titleRow.push('')
    }
    aoa.unshift(titleRow)
  }

  const ws = XLSX.utils.aoa_to_sheet(aoa)
  const headerRowIndex = topTitle ? 1 : 0

  if (topTitle && headers.length > 0) {
    if (!ws['!merges']) ws['!merges'] = []
    const lastCol = Math.max(0, headers.length - 1)
    ws['!merges'].push({ s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } })

    const titleRef = XLSX.utils.encode_cell({ r: 0, c: 0 })
    const titleCell = ws[titleRef]
    if (titleCell && typeof titleCell === 'object') {
      titleCell.s = {
        font: { bold: true, sz: 18, name: '微软雅黑' },
        alignment: { horizontal: 'center', vertical: 'center', wrapText: true }
      }
    }
  }

  /** 表头：加粗、深灰底、白字、居中 */
  const headerSheetStyle = {
    font: { bold: true, sz: 11, name: '微软雅黑', color: { rgb: 'FFFFFF' } },
    fill: { patternType: 'solid', fgColor: { rgb: '4A5568' } },
    alignment: { horizontal: 'center', vertical: 'center', wrapText: true }
  }
  for (let c = 0; c < headers.length; c++) {
    const ref = XLSX.utils.encode_cell({ r: headerRowIndex, c })
    const cell = ws[ref]
    if (cell && typeof cell === 'object') {
      cell.s = {
        font: { ...headerSheetStyle.font },
        fill: { ...headerSheetStyle.fill },
        alignment: { ...headerSheetStyle.alignment }
      }
    }
  }

  if (!ws['!rows']) ws['!rows'] = []
  if (topTitle) {
    ws['!rows'][0] = { hpt: 32 }
    ws['!rows'][headerRowIndex] = { hpt: 24 }
  } else {
    ws['!rows'][headerRowIndex] = { hpt: 24 }
  }

  const wb = XLSX.utils.book_new()
  const sheetName = (extra && extra.sheetName) || '解析结果'
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31))
  XLSX.writeFile(wb, fileName || `import_preview_${Date.now()}.xlsx`)
}
