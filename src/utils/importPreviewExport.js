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

/** 耗材档案新增导入 V2.1：系统下载模板必备表头前缀（第 3 行） */
export const MATERIAL_IMPORT_ADD_REQUIRED_HEADER_PREFIXES = [
  '1产品编码',
  '2产品名称',
  '5单位',
  '9库房分类编码',
  '10财务分类编码',
  '11生产厂家',
  '12供应商'
]

/** 耗材档案更新导入：系统导出模板必备表头 */
export const MATERIAL_IMPORT_UPDATE_REQUIRED_HEADERS = [
  '耗材编码',
  '耗材名称',
  '生产厂家',
  'UDI码'
]

/**
 * 校验表头是否匹配系统模板（严格前缀/全名，不用宽松别名）
 * @param {string[]} headers
 * @param {string[]} required
 * @param {'prefix'|'exact'} [mode='prefix']
 * @returns {boolean}
 */
export function matchImportTemplateHeaders(headers, required, mode = 'prefix') {
  const list = (headers || []).map((h) => String(h || '').trim()).filter(Boolean)
  if (!required || !required.length) return true
  return required.every((need) => {
    const n = String(need || '').trim()
    if (!n) return true
    return list.some((h) => {
      if (mode === 'exact') return h === n
      return h === n || h.indexOf(n) === 0
    })
  })
}

/**
 * 本地读取 Excel 为预览行（上传后立刻展示明细，尚未服务端校验）
 * @param {File|Blob} file
 * @param {Object} [options]
 * @param {number} [options.headerRowIndex=0] 表头所在行（0-based）；新增导入 V2.1 为 2
 * @param {string[]} [options.hideColumns] 隐藏列名
 * @param {string[]} [options.requiredHeaderPrefixes] 必备表头前缀（不满足则抛错）
 * @param {string[]} [options.requiredHeaders] 必备表头全名（不满足则抛错）
 * @param {string} [options.templateErrorMessage] 模板不符时的提示
 * @returns {Promise<{ rows: Object[], columns: string[] }>}
 */
export function parseExcelFileToPreviewRows(file, options = {}) {
  const headerRowIndex = options.headerRowIndex != null ? Number(options.headerRowIndex) : 0
  const hideSet = new Set((options.hideColumns || []).filter(Boolean))
  const templateErrorMessage = options.templateErrorMessage || '请核对模板，无法解析！'
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('未选择文件'))
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const buf = new Uint8Array(e.target.result)
        const wb = XLSX.read(buf, { type: 'array', cellDates: true })
        const sheet = wb.Sheets[wb.SheetNames[0]]
        const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false })
        if (!aoa || aoa.length <= headerRowIndex) {
          reject(new Error(templateErrorMessage))
          return
        }
        const rawHeaders = aoa[headerRowIndex] || []
        const cols = []
        for (let i = 0; i < rawHeaders.length; i++) {
          const name = String(rawHeaders[i] != null ? rawHeaders[i] : '').trim()
          if (!name || hideSet.has(name) || name.charAt(0) === '_') continue
          if (name.indexOf('解析后') === 0) continue
          cols.push({ index: i, name })
        }
        const headerNames = cols.map((c) => c.name)
        if (options.requiredHeaderPrefixes && options.requiredHeaderPrefixes.length) {
          if (!matchImportTemplateHeaders(headerNames, options.requiredHeaderPrefixes, 'prefix')) {
            reject(new Error(templateErrorMessage))
            return
          }
        }
        if (options.requiredHeaders && options.requiredHeaders.length) {
          if (!matchImportTemplateHeaders(headerNames, options.requiredHeaders, 'exact')) {
            reject(new Error(templateErrorMessage))
            return
          }
        }
        const formatCell = (v) => {
          if (v == null || v === '') return ''
          if (v instanceof Date && !isNaN(v.getTime())) {
            const y = v.getFullYear()
            const m = String(v.getMonth() + 1).padStart(2, '0')
            const d = String(v.getDate()).padStart(2, '0')
            return `${y}-${m}-${d}`
          }
          return String(v).trim()
        }
        const rows = []
        for (let r = headerRowIndex + 1; r < aoa.length; r++) {
          const line = aoa[r] || []
          const row = {}
          let hasData = false
          cols.forEach(({ index, name }) => {
            const val = formatCell(line[index])
            row[name] = val
            if (val) hasData = true
          })
          if (!hasData) continue
          if (!Object.prototype.hasOwnProperty.call(row, '数据校验结果')) {
            row['数据校验结果'] = '待校验'
          } else if (!row['数据校验结果']) {
            row['数据校验结果'] = '待校验'
          }
          rows.push(row)
        }
        const dataCols = cols.map((c) => c.name).filter((n) => n !== '数据校验结果')
        resolve({
          rows,
          columns: ['数据校验结果', ...dataCols]
        })
      } catch (err) {
        reject(err instanceof Error ? err : new Error(String(err)))
      }
    }
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsArrayBuffer(file)
  })
}
