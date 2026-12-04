<template>
  <div class="app-container contract-report-shell" :class="{ 'is-modal-open': pdfPreviewOpen }">
    <el-tabs v-model="activeTab" type="card" class="inventory-tabs-compact" @tab-click="onTabClick">
      <el-tab-pane label="合同明细表" name="detail" />
      <el-tab-pane label="合同汇总表" name="summary" />
    </el-tabs>

    <div class="app-container list-page contract-report-page">
      <div class="form-fields-container list-query-panel" v-show="showSearch">
        <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
          <div class="ctk-query-top-fields">
            <el-input
              v-model="queryParams.billNo"
              placeholder="单号"
              clearable
              class="report-query-input"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.contractNo"
              placeholder="合同编号"
              clearable
              class="report-query-input"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.contractName"
              placeholder="合同名称"
              clearable
              class="report-query-input"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-model="queryParams.supplierKeyword"
              placeholder="供应商"
              clearable
              class="report-query-input"
              @keyup.enter.native="handleQuery"
            />
            <el-input
              v-if="activeTab === 'detail'"
              v-model="queryParams.materialName"
              placeholder="产品名称"
              clearable
              class="report-query-input"
              @keyup.enter.native="handleQuery"
            />
          </div>
          <el-row :gutter="16" class="query-row-second">
            <el-col :span="24" class="query-row-second-inner">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
                <el-radio-button label="bill">申请日期</el-radio-button>
                <el-radio-button label="audit">审核日期</el-radio-button>
              </el-radio-group>
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker report-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker report-query-date"
              />
              <el-select v-model="queryParams.billStatus" placeholder="状态" clearable class="report-query-select">
                <el-option
                  v-for="item in queryBillStatusOptions"
                  :key="'qs-' + item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
              <div class="ctk-query-actions query-actions">
                <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
                <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
              </div>
            </el-col>
          </el-row>
        </el-form>
      </div>

      <el-row :gutter="0" class="list-toolbar ctk-list-toolbar">
        <div class="list-toolbar-left">
          <el-button
            type="warning"
            size="small"
            icon="el-icon-download"
            class="spd-btn"
            @click="handleExport"
          >导出</el-button>
        </div>
        <div class="list-toolbar-right">
          <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
        </div>
      </el-row>

      <div class="table-container apply-table-panel" ref="tablePanel">
        <el-table
          v-show="activeTab === 'detail'"
          ref="detailTable"
          v-loading="loading"
          :data="detailList"
          class="report-detail-main-table"
          row-key="id"
          :row-class-name="detailRowClassName"
          :height="mainTableHeight"
          border
          stripe
          @selection-change="handleSelectionChange"
          @row-dblclick="handleDetailRowDblclick"
        >
          <el-table-column type="selection" width="55" align="center" header-align="center" class-name="report-select-col" />
          <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="report-index-col" />
          <el-table-column label="单号" align="center" prop="billNo" min-width="150" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.billNo || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="合同编号" align="center" prop="contractNo" min-width="140" show-overflow-tooltip resizable label-class-name="list-th-accent">
            <template slot-scope="scope"><span>{{ scope.row.contractNo || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="合同名称" align="center" prop="contractName" min-width="160" show-overflow-tooltip resizable sortable>
            <template slot-scope="scope"><span>{{ scope.row.contractName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="合同金额" align="center" prop="contractAmt" min-width="110" show-overflow-tooltip resizable label-class-name="list-th-accent">
            <template slot-scope="scope"><span>{{ formatAmt(scope.row.contractAmt) }}</span></template>
          </el-table-column>
          <el-table-column label="合同开始日期" align="center" prop="contractStartDate" min-width="120" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ formatDateOnly(scope.row.contractStartDate) }}</span></template>
          </el-table-column>
          <el-table-column label="合同结束日期" align="center" prop="contractEndDate" min-width="120" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ formatDateOnly(scope.row.contractEndDate) }}</span></template>
          </el-table-column>
          <el-table-column label="产品编码" align="center" prop="materialCode" min-width="120" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.materialCode || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="产品名称" align="left" header-align="center" prop="materialName" min-width="160" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.materialName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="规格" align="center" prop="speci" min-width="110" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.speci || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="型号" align="center" prop="model" min-width="100" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.model || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="单位" align="center" prop="unitName" width="70" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.unitName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="单价" align="center" prop="unitPrice" min-width="100" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ formatAmt(scope.row.unitPrice) }}</span></template>
          </el-table-column>
          <el-table-column label="注册证号" align="center" prop="regNo" min-width="140" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.regNo || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="生产厂家" align="center" prop="manufacturer" min-width="140" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.manufacturer || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="供应商" align="center" prop="supplierName" min-width="140" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.supplierName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="申请人" align="center" prop="createByName" min-width="100" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.createByName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="申请日期" align="center" prop="billDate" min-width="110" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ formatDateOnly(scope.row.billDate) }}</span></template>
          </el-table-column>
          <el-table-column label="审核人" align="center" prop="auditByName" min-width="100" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.auditByName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="审核日期" align="center" prop="auditDate" min-width="160" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ formatDateTime(scope.row.auditDate) }}</span></template>
          </el-table-column>
          <el-table-column label="预览" align="center" width="90" class-name="small-padding report-preview-col">
            <template slot-scope="scope">
              <el-button
                v-if="hasContractPdf(scope.row)"
                size="small"
                type="text"
                icon="el-icon-view"
                style="padding: 0 4px; margin: 0;"
                @click="handlePreviewPdf(scope.row)"
              >预览</el-button>
              <span v-else>--</span>
            </template>
          </el-table-column>
        </el-table>

        <el-table
          v-show="activeTab === 'summary'"
          ref="summaryTable"
          v-loading="loading"
          :data="summaryList"
          class="report-detail-main-table"
          :row-key="summaryRowKey"
          :row-class-name="summaryRowClassName"
          :height="mainTableHeight"
          border
          stripe
          @selection-change="handleSelectionChange"
          @row-dblclick="handleSummaryRowDblclick"
        >
          <el-table-column type="selection" width="55" align="center" header-align="center" class-name="report-select-col" />
          <el-table-column label="序号" align="center" prop="index" width="55" show-overflow-tooltip resizable class-name="report-index-col" />
          <el-table-column label="供应商" align="center" prop="supplierName" min-width="220" show-overflow-tooltip resizable>
            <template slot-scope="scope"><span>{{ scope.row.supplierName || '--' }}</span></template>
          </el-table-column>
          <el-table-column label="合同金额" align="center" prop="contractAmt" min-width="160" show-overflow-tooltip resizable label-class-name="list-th-accent">
            <template slot-scope="scope"><span>{{ formatAmt(scope.row.contractAmt) }}</span></template>
          </el-table-column>
        </el-table>

        <div
          class="apply-pagination-wrap apply-pager-bar"
          ref="paginationWrap"
          style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
        >
          <div class="pagination-summary" />
          <pagination
            :total="total"
            :page.sync="queryParams.pageNum"
            :limit.sync="queryParams.pageSize"
            :pager-count="7"
            @pagination="getList"
          />
        </div>
      </div>
    </div>

    <ContractPdfPreviewDialog ref="pdfPreview" @close="pdfPreviewOpen = false" />
  </div>
</template>

<script>
import { listContractReportDetail, listContractReportSummary } from '@/api/caigou/contract'

export default {
  name: 'PurchaseContractReport',
  components: {
    ContractPdfPreviewDialog: () => import('../components/ContractPdfPreviewDialog')
  },
  data() {
    return {
      activeTab: 'detail',
      loading: false,
      showSearch: true,
      pdfPreviewOpen: false,
      mainTableHeight: 400,
      total: 0,
      detailList: [],
      summaryList: [],
      selectedRows: [],
      queryBillStatusOptions: [
        { label: '全部', value: '' },
        { label: '未提交', value: '0' },
        { label: '未审核', value: '1' },
        { label: '已审核', value: '2' }
      ],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        contractNo: null,
        contractName: null,
        supplierKeyword: null,
        materialName: null,
        billStatus: '',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
    }
  },
  mounted() {
    this.scheduleLayoutRefresh()
    requestAnimationFrame(() => this.getList())
    window.addEventListener('resize', this.onWindowResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onWindowResize)
  },
  watch: {
    showSearch() { this.scheduleLayoutRefresh() },
    total() { this.scheduleLayoutRefresh() },
    activeTab() {
      this.scheduleLayoutRefresh()
      this.$nextTick(() => this.doLayoutCurrentTable())
    },
    pdfPreviewOpen() { this.scheduleLayoutRefresh() }
  },
  methods: {
    summaryRowKey(row) {
      return row.supplierId != null ? ('s-' + row.supplierId) : ('i-' + row.index)
    },
    formatAmt(v) {
      if (v == null || v === '') return '--'
      const n = Number(v)
      if (!Number.isFinite(n)) return '--'
      return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    formatDateOnly(v) {
      if (v == null || v === '') return '--'
      const s = String(v)
      return s.length >= 10 ? s.substring(0, 10) : s
    },
    formatDateTime(v) {
      if (v == null || v === '') return '--'
      return String(v)
    },
    getStatDate() {
      const d = new Date()
      d.setDate(d.getDate() - 30)
      return this.formatDate(d)
    },
    getEndDate() {
      return this.formatDate(new Date())
    },
    formatDate(d) {
      const pad = (n) => (n < 10 ? '0' + n : '' + n)
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
    },
    buildQueryParams() {
      const params = { ...this.queryParams }
      const trimOrNull = (v) => {
        const s = v != null ? String(v).trim() : ''
        return s || null
      }
      params.billNo = trimOrNull(params.billNo)
      params.contractNo = trimOrNull(params.contractNo)
      params.contractName = trimOrNull(params.contractName)
      params.supplierKeyword = trimOrNull(params.supplierKeyword)
      params.materialName = this.activeTab === 'detail' ? trimOrNull(params.materialName) : null
      if (params.billStatus == null) params.billStatus = ''
      return params
    },
    onWindowResize() { this.updateMainTableHeight() },
    doLayoutCurrentTable() {
      const table = this.activeTab === 'summary' ? this.$refs.summaryTable : this.$refs.detailTable
      if (table && table.doLayout) table.doLayout()
      this.$nextTick(() => this.syncReportTableSticky())
    },
    syncReportTableSticky() {
      const table = this.activeTab === 'summary' ? this.$refs.summaryTable : this.$refs.detailTable
      const root = table && table.$el
      if (!root) return
      const bodyWrap = root.querySelector('.el-table__body-wrapper')
      if (!bodyWrap) return
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth)
      root.style.setProperty('--report-v-scrollbar', `${sw}px`)
    },
    /** 与到货验收一致：按翻页真实高度铺满，滑动条贴底栏（勿再额外 +8） */
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel
      const pagWrap = this.$refs.paginationWrap
      if (!panel || !panel.getBoundingClientRect) return
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height
      if (!panelH) return
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 48)
      const height = Math.max(200, Math.floor(panelH - pagH))
      if (Math.abs(this.mainTableHeight - height) >= 2) this.mainTableHeight = height
      this.$nextTick(() => this.doLayoutCurrentTable())
    },
    scheduleLayoutRefresh() {
      const run = () => this.updateMainTableHeight()
      this.$nextTick(() => {
        run()
        requestAnimationFrame(() => {
          run()
          ;[50, 120, 300].forEach((ms) => setTimeout(run, ms))
        })
      })
    },
    onTabClick() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || []
    },
    detailRowClassName({ row }) {
      if (!row || !this.selectedRows || !this.selectedRows.length) return ''
      const hit = this.selectedRows.some((r) => r && r.id === row.id)
      return hit ? 'report-row-selected' : ''
    },
    summaryRowClassName({ row }) {
      if (!row || !this.selectedRows || !this.selectedRows.length) return ''
      const key = this.summaryRowKey(row)
      const hit = this.selectedRows.some((r) => r && this.summaryRowKey(r) === key)
      return hit ? 'report-row-selected' : ''
    },
    /** 双击行切换勾选；再双击取消 */
    handleDetailRowDblclick(row, column) {
      if (!row) return
      if (column && (column.type === 'selection' || column.label === '预览')) return
      const table = this.$refs.detailTable
      if (!table || typeof table.toggleRowSelection !== 'function') return
      const selected = (this.selectedRows || []).some((r) => r && r.id === row.id)
      table.toggleRowSelection(row, !selected)
    },
    handleSummaryRowDblclick(row, column) {
      if (!row) return
      if (column && column.type === 'selection') return
      const table = this.$refs.summaryTable
      if (!table || typeof table.toggleRowSelection !== 'function') return
      const key = this.summaryRowKey(row)
      const selected = (this.selectedRows || []).some((r) => r && this.summaryRowKey(r) === key)
      table.toggleRowSelection(row, !selected)
    },
    getList() {
      this.loading = true
      const params = this.buildQueryParams()
      const req = this.activeTab === 'summary'
        ? listContractReportSummary(params)
        : listContractReportDetail(params)
      req.then((res) => {
        const rows = (res && res.rows) || []
        const mapped = rows.map((r, idx) => ({
          ...r,
          index: (this.queryParams.pageNum - 1) * this.queryParams.pageSize + idx + 1
        }))
        if (this.activeTab === 'summary') this.summaryList = mapped
        else this.detailList = mapped
        this.total = (res && res.total) || 0
      }).finally(() => {
        this.loading = false
        this.scheduleLayoutRefresh()
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        contractNo: null,
        contractName: null,
        supplierKeyword: null,
        materialName: null,
        billStatus: '',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
      this.getList()
    },
    handleExport() {
      const params = this.buildQueryParams()
      delete params.pageNum
      delete params.pageSize
      const isSummary = this.activeTab === 'summary'
      const url = isSummary ? 'caigou/contract/report/exportSummary' : 'caigou/contract/report/exportDetail'
      const fileName = isSummary
        ? `合同汇总表_${new Date().getTime()}.xlsx`
        : `合同明细表_${new Date().getTime()}.xlsx`
      this.download(url, params, fileName)
    },
    hasContractPdf(row) {
      const dialog = this.$refs.pdfPreview
      if (dialog && typeof dialog.hasPdf === 'function') return dialog.hasPdf(row)
      if (!row) return false
      if (row.pdfFilePath) return true
      if (!row.pdfFiles) return false
      try {
        const arr = typeof row.pdfFiles === 'string' ? JSON.parse(row.pdfFiles) : row.pdfFiles
        return Array.isArray(arr) && arr.some((item) => item && (item.filePath || item.path))
      } catch (e) {
        return false
      }
    },
    handlePreviewPdf(row) {
      if (!this.hasContractPdf(row)) {
        this.$modal.msgWarning('尚未上传合同 PDF')
        return
      }
      const previewRow = {
        ...row,
        id: row.contractId != null ? row.contractId : row.id
      }
      const open = () => {
        const dialog = this.$refs.pdfPreview
        if (!dialog || typeof dialog.open !== 'function') return
        const ok = dialog.open(previewRow)
        if (ok) this.pdfPreviewOpen = true
        else this.$modal.msgWarning('尚未上传合同 PDF')
      }
      if (!this.$refs.pdfPreview) {
        this.$nextTick(() => open())
        return
      }
      open()
    }
  }
}
</script>

<style scoped>
/* 外层：顶边略紧（Tab 上移），左/右/底 8px 对齐到货验收 */
.contract-report-shell {
  display: flex !important;
  flex-direction: column !important;
  height: calc(100vh - 84px) !important;
  max-height: calc(100vh - 84px) !important;
  min-height: calc(100vh - 84px) !important;
  padding-top: 4px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-bottom: 8px !important;
  box-sizing: border-box !important;
  overflow: hidden !important;
  position: relative;
}
.inventory-tabs-compact {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  flex: 0 0 auto;
}
.inventory-tabs-compact >>> .el-tabs__header {
  margin: 0 0 4px !important;
}
.inventory-tabs-compact >>> .el-tabs__nav-wrap {
  margin-bottom: 0 !important;
}
.inventory-tabs-compact >>> .el-tabs__item {
  font-weight: 700 !important;
}
.contract-report-shell >>> .app-container.contract-report-page {
  flex: 1 1 auto !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  padding: 0 !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
}
.contract-report-page .list-query-panel,
.contract-report-page .form-fields-container {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  flex: 0 0 auto;
}
/* 搜索区与工具栏、工具栏与表格：与到货验收 list-toolbar 上下各 6px 一致 */
.contract-report-page .ctk-list-toolbar.list-toolbar {
  margin-top: 6px !important;
  margin-bottom: 6px !important;
  flex: 0 0 auto;
  flex-wrap: nowrap !important;
  align-items: center !important;
}
.ctk-query-top-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-bottom: 8px;
  box-sizing: border-box;
}
.query-row-second {
  margin: 0 !important;
}
.query-row-second-inner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.report-query-input {
  width: 180px !important;
  flex-shrink: 0;
}
.report-query-input >>> .el-input__inner {
  width: 180px !important;
}
.report-query-select {
  width: 140px !important;
  flex-shrink: 0;
}
.report-query-date {
  width: 138px !important;
  flex-shrink: 0;
}
.apply-date-type-group {
  flex-shrink: 0;
  margin-right: 0;
}
.query-date-sep {
  flex-shrink: 0;
  color: #606266;
  line-height: 32px;
}
.ctk-query-actions.query-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  margin-left: 0;
}
.contract-report-page .table-container.apply-table-panel {
  margin: 0 !important;
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  overflow: hidden;
}
.contract-report-page .table-container .report-detail-main-table {
  flex: 0 0 auto;
  margin: 0 !important;
  margin-bottom: 0 !important;
  border-radius: 10px 10px 0 0;
  box-shadow: none !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th.el-table__cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  height: 34px !important;
  padding: 4px 6px !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th > .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th > .cell {
  font-weight: 700 !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th.list-th-accent,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th.list-th-accent > .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__header-wrapper th.list-th-accent .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent > .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__fixed-header-wrapper th.list-th-accent .cell {
  color: #513AEF !important;
  font-weight: 700 !important;
}
.contract-report-page .table-container >>> .report-detail-main-table td.el-table__cell {
  padding: 10px 6px !important;
}
.contract-report-page .table-container >>> .report-detail-main-table thead th.el-table__cell > .cell,
.contract-report-page .table-container >>> .report-detail-main-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 23px;
  word-break: normal;
  padding: 0 4px;
}
/* sticky 固定选择框/序号/预览：避免 el-table fixed 分表导致悬停不高亮 */
.contract-report-page .table-container >>> .report-detail-main-table.el-table {
  position: relative;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  position: relative !important;
}
.contract-report-page .table-container >>> .report-detail-main-table th.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table th.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
  box-sizing: border-box !important;
}
.contract-report-page .table-container >>> .report-detail-main-table th.report-index-col,
.contract-report-page .table-container >>> .report-detail-main-table td.report-index-col {
  position: sticky !important;
  left: 55px !important;
  z-index: 3;
  width: 55px !important;
  min-width: 55px !important;
  max-width: 55px !important;
  box-sizing: border-box !important;
}
.contract-report-page .table-container >>> .report-detail-main-table td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table td.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table td.report-index-col {
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}
.contract-report-page .table-container >>> .report-detail-main-table th.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table th.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table th.report-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-right: 1px solid #e2e8f0;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.el-table__row--striped td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.el-table__row--striped td.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.el-table__row--striped td.report-index-col {
  background-color: #fafafa !important;
}
.contract-report-page .table-container >>> .report-detail-main-table th.report-preview-col,
.contract-report-page .table-container >>> .report-detail-main-table td.report-preview-col {
  position: sticky !important;
  z-index: 3;
  box-sizing: border-box !important;
}
.contract-report-page .table-container >>> .report-detail-main-table td.report-preview-col {
  right: 0 !important;
  background-color: #fff !important;
  border-left: 1px solid #e2e8f0;
}
.contract-report-page .table-container >>> .report-detail-main-table th.report-preview-col {
  right: var(--report-v-scrollbar, 0px) !important;
  z-index: 4;
  background-color: #f1f5f9 !important;
  border-left: 1px solid #e2e8f0;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.el-table__row--striped td.report-preview-col {
  background-color: #fafafa !important;
}

.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr > td,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr > td .cell {
  transition: none !important;
}
/* 整行悬停含 sticky 列 */
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td.report-index-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr:hover > td.report-preview-col {
  background-color: #D6EBFF !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td.report-index-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected > td.report-preview-col {
  background-color: #B8DAFF !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td .cell,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td.report-select-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td.el-table-column--selection,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td.report-index-col,
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body tr.report-row-selected:hover > td.report-preview-col {
  background-color: #A0CBFF !important;
}
/* 横向滚动条：贴表格底、翻页栏之上（对齐库存查询/到货验收） */
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body-wrapper::-webkit-scrollbar,
.contract-report-page .table-container >>> .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body-wrapper::-webkit-scrollbar:horizontal,
.contract-report-page .table-container >>> .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-track,
.contract-report-page .table-container >>> .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
.contract-report-page .table-container >>> .report-detail-main-table .el-table__body-wrapper::-webkit-scrollbar-thumb,
.contract-report-page .table-container >>> .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}

/* 底部分页：上下留白各 8px，无顶部分割线，滑动条落在明细框底（对齐到货验收） */
.contract-report-page .apply-pagination-wrap,
.contract-report-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 8px 14px !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  box-sizing: border-box !important;
  background: #fff !important;
  line-height: 1 !important;
  z-index: 2 !important;
  overflow: hidden !important;
}
.contract-report-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  padding: 0 !important;
  font-size: 13px;
  color: #606266;
  line-height: 28px !important;
  flex: 1 1 auto !important;
  min-width: 120px;
}
.contract-report-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
}
</style>
