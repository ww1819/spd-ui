<template>
  <div class="inv-detail-print-page" :class="{ 'is-landscape': isLandscape }">
    <div class="inv-detail-print-toolbar no-print">
      <el-button type="text" size="small" class="toolbar-back" @click="handleBack">
        <i class="el-icon-back" /> 返回
      </el-button>
      <div class="toolbar-center">
        <el-button
          type="danger"
          size="medium"
          class="toolbar-print-btn"
          :disabled="!printReady"
          @click="handleBrowserPrint"
        >打印</el-button>
      </div>
      <div class="toolbar-right">
        <span class="toolbar-label">打印模板</span>
        <el-radio-group v-model="printOrientation" size="small">
          <el-radio-button label="portrait">纵向</el-radio-button>
          <el-radio-button label="landscape">横向</el-radio-button>
        </el-radio-group>
        <span class="toolbar-tip">纵向 A4 每页 36 行 · 横向每页 24 行</span>
        <span class="toolbar-tip toolbar-zoom-tip">双击表格选中/取消后滚轮缩放 · Ctrl+滚轮也可 · 当前 {{ previewZoomPercent }}%</span>
      </div>
    </div>

    <div v-if="loadError" class="inv-detail-print-error no-print">{{ loadError }}</div>

    <div v-loading="loading" class="inv-detail-print-body">
      <div
        class="inv-print-zoom-stage no-print-select"
        :class="{ 'is-selected': previewSelected }"
        tabindex="0"
        ref="zoomStage"
        @mousedown.stop
        @click.stop
        @dblclick.stop.prevent="togglePreviewSelected"
      >
        <div class="inv-print-zoom-scaler" :style="previewZoomStyle">
          <div ref="inventoryPrintRef" class="inventory-detail-print-root">
        <div
          v-for="(page, pageIdx) in printPages"
          :key="'print-page-' + pageIdx"
          class="inv-print-page"
        >
          <div class="inv-print-head">
            <div class="inv-print-page-no">共{{ printPages.length }}页</div>
            <div class="inv-print-title">{{ printTitle }}</div>
          </div>
          <table class="inv-print-table">
            <thead>
              <tr>
                <th class="col-idx">序号</th>
                <th class="col-wh">仓库</th>
                <th class="col-code">产品编码</th>
                <th class="col-name">产品名称</th>
                <th class="col-speci">规格</th>
                <th class="col-unit">单位</th>
                <th class="col-price">单价</th>
                <th class="col-qty">库存数量</th>
                <th class="col-amt">金额</th>
                <th class="col-date">生产日期</th>
                <th class="col-date">有效期</th>
                <th class="col-batch">批号</th>
                <th class="col-factory">生产厂家</th>
                <th class="col-supplier">供应商</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in page.items" :key="'print-row-' + item.serial">
                <td class="col-idx"><span class="cell-clip">{{ item.serial }}</span></td>
                <td class="col-wh"><span class="cell-clip">{{ (item.row.warehouse && item.row.warehouse.name) || '' }}</span></td>
                <td class="col-code"><span class="cell-clip">{{ (item.row.material && item.row.material.code) || '' }}</span></td>
                <td class="td-left col-name"><span class="cell-clip">{{ (item.row.material && item.row.material.name) || '' }}</span></td>
                <td class="td-left col-speci"><span class="cell-clip">{{ (item.row.material && item.row.material.speci) || '' }}</span></td>
                <td class="col-unit"><span class="cell-clip">{{ printUnitName(item.row) }}</span></td>
                <td class="td-left col-price"><span class="cell-clip">{{ printPrice(item.row.unitPrice) }}</span></td>
                <td class="td-left col-qty"><span class="cell-clip">{{ item.row.qty != null ? item.row.qty : '' }}</span></td>
                <td class="td-left col-amt"><span class="cell-clip">{{ printAmt(item.row.amt) }}</span></td>
                <td class="col-date"><span class="cell-clip">{{ printYmd(item.row.beginTime) }}</span></td>
                <td class="col-date"><span class="cell-clip">{{ printYmd(item.row.endTime) }}</span></td>
                <td class="col-batch"><span class="cell-clip">{{ item.row.materialNo || '' }}</span></td>
                <td class="td-left col-factory"><span class="cell-clip">{{ (item.row.material && item.row.material.fdFactory && item.row.material.fdFactory.factoryName) || '' }}</span></td>
                <td class="td-left col-supplier"><span class="cell-clip">{{ (item.row.supplier && item.row.supplier.name) || '' }}</span></td>
              </tr>
              <tr v-for="n in page.emptyCount" :key="'print-empty-' + pageIdx + '-' + n" class="inv-print-empty-row">
                <td class="col-idx"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-wh"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-code"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-name"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-speci"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-unit"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-price"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-qty"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-amt"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-date"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-date"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-batch"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-factory"><span class="cell-clip">&nbsp;</span></td>
                <td class="col-supplier"><span class="cell-clip">&nbsp;</span></td>
              </tr>
              <tr class="inv-print-subtotal-row">
                <td colspan="4" class="td-left">小计:</td>
                <td colspan="4" class="td-left nowrap"><span class="cell-clip">数量：{{ page.qty }}</span></td>
                <td colspan="6" class="td-left nowrap"><span class="cell-clip">金额：{{ printAmt(page.amt) }}</span></td>
              </tr>
              <tr v-if="pageIdx === printPages.length - 1" class="inv-print-total-row">
                <td colspan="4" class="td-left">总合计:</td>
                <td colspan="4" class="td-left nowrap"><span class="cell-clip">数量：{{ printTotalQty }}</span></td>
                <td colspan="6" class="td-left nowrap"><span class="cell-clip">金额：{{ printAmt(printTotalAmt) }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { PRINT_FONT_EXTRA_STYLE } from '@/utils/printFont'
import hospitalNameMixin from '@/mixins/hospitalNameMixin'

const INV_DETAIL_PRINT_STORAGE_KEY = 'spd_inventory_detail_print_payload'
const PORTRAIT_ROWS = 36
const LANDSCAPE_ROWS = 24

export default {
  name: 'InventoryDetailPrintPage',
  mixins: [hospitalNameMixin],
  data() {
    return {
      loading: true,
      loadError: '',
      printRows: [],
      printTitleDate: '',
      printOrientation: 'portrait',
      previewSelected: false,
      previewZoom: 1.6
    }
  },
  computed: {
    isLandscape() {
      return this.printOrientation === 'landscape'
    },
    rowsPerPage() {
      return this.isLandscape ? LANDSCAPE_ROWS : PORTRAIT_ROWS
    },
    printReady() {
      return !this.loading && !this.loadError && (this.printRows || []).length > 0
    },
    previewZoomPercent() {
      return Math.round((Number(this.previewZoom) || 1.6) * 100)
    },
    previewZoomStyle() {
      const z = Number(this.previewZoom) || 1.6
      // zoom 影响布局高度，便于多页预览滚动；打印只取 inventoryPrintRef，不受缩放影响
      return { zoom: String(z) }
    },
    printTitle() {
      const name = this.hospitalName || ''
      const date = this.printTitleDate ? `(${this.printTitleDate})` : ''
      return `${name}库存明细查询表${date}`
    },
    printTotalQty() {
      return (this.printRows || []).reduce((s, r) => s + Number(r.qty || 0), 0)
    },
    printTotalAmt() {
      return (this.printRows || []).reduce((s, r) => s + Number(r.amt || 0), 0)
    },
    printPages() {
      const rows = this.printRows || []
      const size = Math.max(1, this.rowsPerPage)
      const pages = []
      for (let i = 0; i < rows.length; i += size) {
        const chunk = rows.slice(i, i + size)
        const items = chunk.map((row, j) => ({
          row,
          serial: i + j + 1
        }))
        const isLast = i + size >= rows.length
        pages.push({
          items,
          emptyCount: isLast ? 0 : Math.max(0, size - chunk.length),
          qty: chunk.reduce((s, r) => s + Number(r.qty || 0), 0),
          amt: chunk.reduce((s, r) => s + Number(r.amt || 0), 0)
        })
      }
      return pages
    }
  },
  mounted() {
    this.loadPayload()
    this.$nextTick(() => this.bindPreviewWheel())
  },
  beforeDestroy() {
    this.unbindPreviewWheel()
  },
  methods: {
    bindPreviewWheel() {
      this.unbindPreviewWheel()
      const el = this.$refs.zoomStage
      if (!el || typeof el.addEventListener !== 'function') return
      this._onPreviewWheelNative = (e) => this.onPreviewWheel(e)
      el.addEventListener('wheel', this._onPreviewWheelNative, { passive: false })
    },
    unbindPreviewWheel() {
      const el = this.$refs.zoomStage
      if (el && this._onPreviewWheelNative && typeof el.removeEventListener === 'function') {
        el.removeEventListener('wheel', this._onPreviewWheelNative)
      }
      this._onPreviewWheelNative = null
    },
    togglePreviewSelected() {
      this.previewSelected = !this.previewSelected
    },
    onPreviewWheel(e) {
      if (!e) return
      const shouldZoom = this.previewSelected || e.ctrlKey || e.metaKey
      if (!shouldZoom) return
      if (typeof e.preventDefault === 'function') e.preventDefault()
      if (typeof e.stopPropagation === 'function') e.stopPropagation()
      const delta = e.deltaY || 0
      if (!delta) return
      const step = delta > 0 ? -0.1 : 0.1
      const next = Math.min(2.5, Math.max(0.5, Math.round((this.previewZoom + step) * 10) / 10))
      this.previewZoom = next
    },
    loadPayload() {
      this.loading = true
      this.loadError = ''
      try {
        const raw = sessionStorage.getItem(INV_DETAIL_PRINT_STORAGE_KEY)
        if (!raw) {
          this.loadError = '未找到打印数据，请返回列表重新点击打印'
          this.printRows = []
          return
        }
        const payload = JSON.parse(raw)
        const rows = (payload && payload.rows) || []
        if (!rows.length) {
          this.loadError = '暂无数据可打印'
          this.printRows = []
          return
        }
        this.printRows = rows
        this.printTitleDate = (payload && payload.titleDate) || this.formatTitleDate(new Date())
        this.printOrientation = 'portrait'
      } catch (e) {
        console.error(e)
        this.loadError = '打印数据解析失败，请返回列表重试'
        this.printRows = []
      } finally {
        this.loading = false
      }
    },
    formatTitleDate(now) {
      const d = now || new Date()
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
    },
    handleBack() {
      const raw = this.$route.query.from
      if (raw != null && String(raw).length) {
        try {
          const path = decodeURIComponent(String(raw))
          if (path.startsWith('/') && !path.startsWith('//')) {
            this.$router.push(path).catch(() => {
              this.$router.replace({ path: '/' })
            })
            return
          }
        } catch (e) {
          // ignore
        }
      }
      this.$router.go(-1)
    },
    handleBrowserPrint() {
      if (!this.printReady) return
      const el = this.$refs.inventoryPrintRef
      if (!el) {
        this.$message && this.$message.error('打印区域未就绪')
        return
      }
      const pageSizeCss = this.isLandscape ? '297mm 210mm' : '210mm 297mm'
      this.$print(el, {
        injectPageSize: true,
        pageMargin: '6mm',
        waitForAssets: true,
        beforePrintDelay: 360,
        extraStyle: PRINT_FONT_EXTRA_STYLE +
          '@page{size:' + pageSizeCss + '!important;margin:6mm!important}' +
          '@media print{@page{size:' + pageSizeCss + '!important;margin:6mm!important}}' +
          'html,body{margin:0!important;padding:0!important;background:#fff!important;color:#000!important;width:auto!important}' +
          '.inventory-detail-print-root{position:static!important;left:auto!important;top:auto!important;width:100%!important;max-width:100%!important;height:auto!important;overflow:visible!important;background:#fff!important}' +
          '.inv-print-page{width:100%;color:#000;box-sizing:border-box;page-break-after:always;break-after:page}' +
          '.inv-print-page:last-child{page-break-after:auto;break-after:auto}' +
          '.inv-print-head{position:relative;margin:0 0 6px;min-height:28px}' +
          '.inv-print-page-no{position:absolute;right:0;top:0;font-size:11px;line-height:1.4;font-weight:400}' +
          '.inv-print-title{text-align:center;font-size:14px;font-weight:700;margin:0;line-height:1.6;padding:4px 48px 0}' +
          '.inv-print-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8px;border:0.15pt solid #bbb}' +
          '.inv-print-table th,.inv-print-table td{border:0.15pt solid #bbb;padding:3px 2px;vertical-align:middle;word-break:break-all}' +
          '.inv-print-table th{font-weight:700;text-align:center;background:#00B0F0!important;color:#fff!important;-webkit-print-color-adjust:exact;print-color-adjust:exact;padding:6px 2px;line-height:1.45;height:28px}' +
          '.inv-print-table td{text-align:center;color:#000}' +
          '.inv-print-table td.td-left{text-align:left}' +
          '.inv-print-table tbody td .cell-clip{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.25;max-height:2.5em;overflow:hidden;word-break:break-all}' +
          '.inv-print-table .col-idx{width:3%}' +
          '.inv-print-table .col-wh{width:6%}' +
          '.inv-print-table .col-code{width:8%}' +
          '.inv-print-table .col-name{width:14%}' +
          '.inv-print-table .col-speci{width:10%}' +
          '.inv-print-table .col-unit{width:3.5%}' +
          '.inv-print-table .col-price{width:5%}' +
          '.inv-print-table .col-qty{width:5%}' +
          '.inv-print-table .col-amt{width:5.5%}' +
          '.inv-print-table .col-date{width:7%}' +
          '.inv-print-table .col-batch{width:6%}' +
          '.inv-print-table .col-factory{width:10%}' +
          '.inv-print-table .col-supplier{width:10%}' +
          '.inv-print-table th.col-price,.inv-print-table th.col-qty,.inv-print-table th.col-amt{text-align:center}' +
          '.inv-print-table td.col-price,.inv-print-table td.col-qty,.inv-print-table td.col-amt{text-align:left}' +
          '.inv-print-table .inv-print-empty-row td{height:22px}' +
          '.inv-print-table .inv-print-subtotal-row td,.inv-print-table .inv-print-total-row td{font-weight:700}' +
          '.inv-print-table .inv-print-subtotal-row td.nowrap,.inv-print-table .inv-print-total-row td.nowrap{white-space:nowrap}' +
          '.inv-print-table .inv-print-subtotal-row td .cell-clip,.inv-print-table .inv-print-total-row td .cell-clip{-webkit-line-clamp:unset;max-height:none;overflow:visible;display:block;white-space:nowrap}'
      }, pageSizeCss)
    },
    printUnitName(row) {
      const m = row && row.material ? row.material : null
      if (!m) return ''
      return (m.fdUnit && m.fdUnit.unitName) ||
        (m.unit && (m.unit.unitName || m.unit.name)) ||
        m.unitName ||
        ''
    },
    printYmd(val) {
      if (!val) return ''
      return this.parseTime ? this.parseTime(val, '{y}-{m}-{d}') : String(val).slice(0, 10)
    },
    printPrice(val) {
      if (val == null || val === '') return ''
      if (this.$options.filters && this.$options.filters.formatPrice) {
        return this.$options.filters.formatPrice(val)
      }
      return String(val)
    },
    printAmt(val) {
      if (val == null || val === '') return ''
      if (this.$options.filters && this.$options.filters.formatCurrency) {
        return this.$options.filters.formatCurrency(val)
      }
      return String(val)
    }
  }
}
</script>

<style scoped>
.inv-detail-print-page {
  /* 全局 html/#app 为 overflow:hidden，预览必须自建可滚区域才能看多页 */
  height: 100vh;
  max-height: 100vh;
  box-sizing: border-box;
  padding: 12px 16px 16px;
  background: #f5f6f7;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.inv-detail-print-toolbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 12px;
  position: relative;
  min-height: 40px;
}
.toolbar-back {
  margin-right: 4px;
  color: #409eff;
  padding-left: 0;
  z-index: 1;
}
.toolbar-center {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1;
}
.toolbar-print-btn {
  min-width: 96px;
  font-weight: 600;
}
.toolbar-right {
  margin-left: auto;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  z-index: 1;
}
.toolbar-label {
  color: #606266;
  font-size: 14px;
}
.toolbar-tip {
  color: #909399;
  font-size: 12px;
}
.inv-detail-print-error {
  flex: 0 0 auto;
  color: #f56c6c;
  margin-bottom: 8px;
}
.inv-detail-print-body {
  flex: 1 1 auto;
  min-height: 0;
  background: #fff;
  padding: 16px 20px;
  border-radius: 4px;
  overflow: auto;
  -webkit-overflow-scrolling: touch;
}
.toolbar-zoom-tip {
  margin-left: 4px;
}
.inv-print-zoom-stage {
  outline: none;
  margin: 0 auto;
  max-width: 100%;
  border: 2px solid transparent;
  border-radius: 4px;
  box-sizing: border-box;
  cursor: default;
}
.inv-print-zoom-stage.is-selected {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.18);
}
.inv-print-zoom-scaler {
  width: 100%;
}
.inventory-detail-print-root {
  width: 210mm;
  max-width: 100%;
  margin: 0 auto;
  background: #fff;
  color: #000;
}
.inv-detail-print-page.is-landscape .inventory-detail-print-root {
  width: 297mm;
}
.inv-print-page {
  width: 100%;
  color: #000;
  box-sizing: border-box;
  page-break-after: always;
  break-after: page;
  margin-bottom: 18px;
  padding-bottom: 12px;
  border-bottom: 1px dashed #dcdfe6;
}
.inv-print-page:last-child {
  page-break-after: auto;
  break-after: auto;
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}
.inv-print-head {
  position: relative;
  margin: 0 0 6px;
  min-height: 28px;
}
.inv-print-page-no {
  position: absolute;
  right: 0;
  top: 0;
  font-size: 11px;
  line-height: 1.4;
  font-weight: 400;
}
.inv-print-title {
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  margin: 0;
  line-height: 1.6;
  padding: 4px 48px 0;
}
.inv-print-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 8px;
  border: 0.15pt solid #bbb;
}
.inv-print-table th,
.inv-print-table td {
  border: 0.15pt solid #bbb;
  padding: 3px 2px;
  vertical-align: middle;
  word-break: break-all;
}
.inv-print-table th {
  font-weight: 700;
  text-align: center;
  padding: 6px 2px;
  line-height: 1.45;
  height: 28px;
  background: #00B0F0 !important;
  color: #fff !important;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.inv-print-table td {
  text-align: center;
}
.inv-print-table td.td-left {
  text-align: left;
}
.inv-print-table tbody td .cell-clip {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-height: 1.25;
  max-height: 2.5em;
  overflow: hidden;
  word-break: break-all;
}
.inv-print-table .col-idx { width: 3%; }
.inv-print-table .col-wh { width: 6%; }
.inv-print-table .col-code { width: 8%; }
.inv-print-table .col-name { width: 14%; }
.inv-print-table .col-speci { width: 10%; }
.inv-print-table .col-unit { width: 3.5%; }
.inv-print-table .col-price { width: 5%; }
.inv-print-table .col-qty { width: 5%; }
.inv-print-table .col-amt { width: 5.5%; }
.inv-print-table .col-date { width: 7%; }
.inv-print-table .col-batch { width: 6%; }
.inv-print-table .col-factory { width: 10%; }
.inv-print-table .col-supplier { width: 10%; }
.inv-print-table th.col-price,
.inv-print-table th.col-qty,
.inv-print-table th.col-amt {
  text-align: center;
}
.inv-print-table td.col-price,
.inv-print-table td.col-qty,
.inv-print-table td.col-amt {
  text-align: left;
}
.inv-print-table .inv-print-empty-row td {
  height: 22px;
}
.inv-print-table .inv-print-subtotal-row td,
.inv-print-table .inv-print-total-row td {
  font-weight: 700;
}
.inv-print-table .inv-print-subtotal-row td.nowrap,
.inv-print-table .inv-print-total-row td.nowrap {
  white-space: nowrap;
}
.inv-print-table .inv-print-subtotal-row td .cell-clip,
.inv-print-table .inv-print-total-row td .cell-clip {
  -webkit-line-clamp: unset;
  max-height: none;
  overflow: visible;
  display: block;
  white-space: nowrap;
}
@media print {
  .no-print {
    display: none !important;
  }
  .inv-detail-print-page {
    height: auto !important;
    max-height: none !important;
    overflow: visible !important;
    display: block !important;
    padding: 0;
    background: #fff;
  }
  .inv-detail-print-body {
    flex: none !important;
    min-height: 0 !important;
    overflow: visible !important;
    padding: 0;
  }
  .inv-print-page {
    margin-bottom: 0;
    padding-bottom: 0;
    border-bottom: none;
  }
}
</style>
