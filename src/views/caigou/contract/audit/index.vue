<template>
  <div class="app-container list-page contract-audit-page" :class="{ 'is-modal-open': open || pdfPreviewOpen }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
              placeholder="单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectSupplier v-model="queryParams.supplierId" />
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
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
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item prop="billStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.billStatus" placeholder="状态" clearable class="apply-query-field">
                <el-option
                  v-for="item in queryBillStatusOptions"
                  :key="'qs-' + item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button type="primary" size="small" icon="el-icon-check" class="spd-btn spd-btn--primary" :disabled="multiple" @click="handleBatchAudit">审批</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="applyMainTable"
        v-loading="loading"
        :data="dataList"
        class="table-compact apply-main-table"
        row-key="id"
        :height="mainTableHeight"
        border
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" :selectable="selectableAuditRow" />
        <el-table-column label="序号" align="center" prop="index" width="60" show-overflow-tooltip resizable />
        <el-table-column label="单号" align="center" prop="billNo" min-width="160" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope">
            <el-button type="text" @click="handleView(scope.row)"><span>{{ scope.row.billNo || '--' }}</span></el-button>
          </template>
        </el-table-column>
        <el-table-column label="合同编号" align="center" prop="contractNo" min-width="140" show-overflow-tooltip resizable label-class-name="list-th-accent" />
        <el-table-column label="合同名称" align="center" prop="contractName" min-width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope"><span>{{ scope.row.contractName || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="合同金额" align="center" prop="contractAmt" min-width="120" show-overflow-tooltip resizable label-class-name="list-th-accent">
          <template slot-scope="scope"><span>{{ formatAmt(scope.row.contractAmt) }}</span></template>
        </el-table-column>
        <el-table-column label="申请人" align="center" prop="createByName" min-width="100" show-overflow-tooltip resizable />
        <el-table-column label="申请日期" align="center" prop="billDate" min-width="120" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope"><span>{{ scope.row.billDate || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="合同开始日期" align="center" prop="contractStartDate" min-width="130" show-overflow-tooltip resizable>
          <template slot-scope="scope"><span>{{ scope.row.contractStartDate || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="合同结束日期" align="center" prop="contractEndDate" min-width="130" show-overflow-tooltip resizable>
          <template slot-scope="scope"><span>{{ scope.row.contractEndDate || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="状态" align="center" prop="billStatus" min-width="100" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <el-tag :type="billStatusTagType(scope.row.billStatus)" size="small">{{ billStatusLabel(scope.row.billStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审核人" align="center" prop="auditByName" min-width="100" show-overflow-tooltip resizable>
          <template slot-scope="scope"><span>{{ scope.row.auditByName || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="审核日期" align="center" prop="auditDate" min-width="160" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope"><span>{{ scope.row.auditDate || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="预览" align="center" width="100" class-name="small-padding">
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
        <el-table-column
          label="操作"
          align="center"
          header-align="center"
          width="100"
          class-name="apply-action-col small-padding fixed-width"
        >
          <template slot-scope="scope">
            <el-button
              size="small"
              type="text"
              icon="el-icon-view"
              style="padding: 0 5px; margin: 0;"
              @click="handleView(scope.row)"
            >查看</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
        <div class="pagination-summary" />
        <pagination :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" :pager-count="7" @pagination="getList" />
      </div>
    </div>

    <ContractEditDialog v-if="editDialogMounted" v-show="open" />
    <ContractPdfPreviewDialog ref="pdfPreview" @close="pdfPreviewOpen = false" />
  </div>
</template>

<script>
import SelectSupplier from '@/components/SelectModel/SelectSupplier'
import { listContract, getContract, auditContract } from '@/api/caigou/contract'

export default {
  name: 'PurchaseContractAudit',
  components: {
    SelectSupplier,
    ContractEditDialog: () => import('../components/ContractEditDialog'),
    ContractPdfPreviewDialog: () => import('../components/ContractPdfPreviewDialog')
  },
  data() {
    return {
      loading: false,
      saving: false,
      showSearch: true,
      mainTableHeight: 400,
      total: 0,
      dataList: [],
      ids: [],
      selectedRows: [],
      multiple: true,
      open: false,
      pdfPreviewOpen: false,
      editDialogMounted: false,
      title: '',
      formReadonly: true,
      dialogMaterialShow: false,
      detailList: [],
      detailSelection: [],
      billStatusOptions: [
        { label: '未提交', value: '0' },
        { label: '未审核', value: '1' },
        { label: '已审核', value: '2' }
      ],
      queryBillStatusOptions: [
        { label: '全部', value: '' },
        { label: '未提交', value: '0' },
        { label: '未审核', value: '1' },
        { label: '已审核', value: '2' }
      ],
      form: {
        id: null,
        billNo: '',
        contractType: 'renew',
        contractNo: '',
        contractName: '',
        contractAmt: undefined,
        supplierId: null,
        billDate: null,
        contractStartDate: null,
        contractEndDate: null,
        bidNo: '',
        contactName: '',
        contactPhone: '',
        companyAddress: '',
        socialCreditCode: '',
        createByName: '',
        billStatus: '',
        remark: ''
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplierId: null,
        billStatus: '1',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
    }
  },
  computed: {
    detailTableHeight() {
      return 'max(240px, calc(100vh - 360px))'
    },
    excludeMaterialIds() {
      return (this.detailList || [])
        .map((d) => d.materialId)
        .filter((id) => id != null && id !== '')
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.updateMainTableHeight()
      requestAnimationFrame(() => {
        this.getList()
        this.prefetchEditDialog()
      })
    })
    window.addEventListener('resize', this.onWindowResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onWindowResize)
  },
  watch: {
    showSearch() { this.$nextTick(() => this.updateMainTableHeight()) },
    total() { this.$nextTick(() => this.updateMainTableHeight()) },
    open(val) { if (!val) this.$nextTick(() => this.updateMainTableHeight()) }
  },
  methods: {
    prefetchEditDialog() {
      const run = () => {
        import('../components/ContractEditDialog').catch(() => {})
        if (!this.editDialogMounted) this.editDialogMounted = true
      }
      if (typeof requestIdleCallback === 'function') requestIdleCallback(() => run(), { timeout: 1500 })
      else setTimeout(run, 300)
    },
    billStatusLabel(status) {
      const hit = (this.billStatusOptions || []).find((item) => String(item.value) === String(status))
      return (hit && hit.label) || '--'
    },
    billStatusTagType(status) {
      const s = String(status == null ? '' : status)
      if (s === '2') return 'success'
      if (s === '1') return 'warning'
      return 'info'
    },
    isPendingAudit(status) {
      return String(status == null ? '' : status) === '1'
    },
    selectableAuditRow(row) {
      return this.isPendingAudit(row && row.billStatus)
    },
    formatAmt(v) {
      if (v == null || v === '') return '--'
      const n = Number(v)
      if (!Number.isFinite(n)) return '--'
      return n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || []
      this.ids = this.selectedRows.map((r) => r.id).filter((id) => id != null)
      this.multiple = !this.ids.length
    },
    getStatDate() {
      const d = new Date()
      d.setDate(d.getDate() - 5)
      return this.formatDate(d)
    },
    getEndDate() {
      return this.formatDate(new Date())
    },
    formatDate(d) {
      const pad = (n) => (n < 10 ? '0' + n : '' + n)
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
    },
    onWindowResize() { this.updateMainTableHeight() },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel
      const pagWrap = this.$refs.paginationWrap
      if (!panel || !panel.getBoundingClientRect) return
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height
      if (!panelH) return
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44)
      const height = Math.max(200, Math.floor(panelH - pagH))
      if (Math.abs(this.mainTableHeight - height) >= 2) this.mainTableHeight = height
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable
        if (table && table.doLayout) table.doLayout()
      })
    },
    getList() {
      this.loading = true
      listContract(this.queryParams)
        .then((res) => {
          const rows = (res && res.rows) || []
          this.dataList = rows.map((r, idx) => ({
            ...r,
            index: (this.queryParams.pageNum - 1) * this.queryParams.pageSize + idx + 1
          }))
          this.total = (res && res.total) || 0
        })
        .finally(() => {
          this.loading = false
          this.$nextTick(() => this.updateMainTableHeight())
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
        supplierId: null,
        billStatus: '1',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
      this.getList()
    },
    cancel() {
      this.open = false
      this.dialogMaterialShow = false
      this.detailList = []
      this.detailSelection = []
    },
    closeEditDialog() {
      this.cancel()
    },
    handleAddDetail() {},
    closeMaterialDialog() { this.dialogMaterialShow = false },
    selectMaterialData() {},
    handleDeleteDetail() {},
    handleDetailSelectionChange(selection) { this.detailSelection = selection || [] },
    onUnitPriceInput() {},
    submitForm() {},
    handleView(row) {
      if (!row || row.id == null) return
      getContract(row.id).then((res) => {
        const data = (res && res.data) || res || {}
        this.formReadonly = true
        this.form = {
          id: data.id || null,
          billNo: data.billNo || '',
          contractType: data.contractType || 'renew',
          contractNo: data.contractNo || '',
          contractName: data.contractName || '',
          contractAmt: data.contractAmt,
          supplierId: data.supplierId || null,
          billDate: data.billDate || null,
          contractStartDate: data.contractStartDate || null,
          contractEndDate: data.contractEndDate || null,
          bidNo: data.bidNo || '',
          contactName: data.contactName || '',
          contactPhone: data.contactPhone || '',
          companyAddress: data.companyAddress || '',
          socialCreditCode: data.socialCreditCode || '',
          createByName: data.createByName || '',
          billStatus: data.billStatus,
          remark: data.remark || ''
        }
        this.detailList = (data.entryList || []).map((e, idx) => ({
          materialId: e.materialId,
          materialCode: e.materialCode || '',
          materialName: e.materialName || '',
          speci: e.speci || '',
          model: e.model || '',
          unit: e.unitName || e.unit || '',
          unitPrice: e.unitPrice,
          manufacturer: e.manufacturer || '',
          regNo: e.regNo || '',
          regValidDate: e.regValidDate || '',
          index: idx + 1
        }))
        this.detailSelection = []
        this.title = '查看合同'
        if (!this.editDialogMounted) this.editDialogMounted = true
        this.$nextTick(() => { this.open = true })
      })
    },
    handleBatchAudit() {
      if (!this.ids.length) return
      this.$modal.confirm('确认审批选中的合同？').then(() => auditContract(this.ids)).then(() => {
        this.$modal.msgSuccess('审批成功')
        this.getList()
      }).catch(() => {})
    },
    hasContractPdf(row) {
      const dialog = this.$refs.pdfPreview
      if (dialog && typeof dialog.hasPdf === 'function') {
        return dialog.hasPdf(row)
      }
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
      const open = () => {
        const dialog = this.$refs.pdfPreview
        if (!dialog || typeof dialog.open !== 'function') return
        const ok = dialog.open(row)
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
