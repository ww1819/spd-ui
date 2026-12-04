<template>
  <div class="app-container list-page contract-page" :class="{ 'is-modal-open': open || pdfUpload.open }">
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
        <el-button type="primary" size="small" icon="el-icon-plus" class="spd-btn spd-btn--primary" @click="handleAdd">新增</el-button>
        <el-button type="primary" size="small" icon="el-icon-upload2" class="spd-btn spd-btn--primary" :disabled="multiple" @click="handleBatchSubmit">提交</el-button>
        <el-button type="danger" size="small" icon="el-icon-delete" class="spd-btn" :disabled="multiple" @click="handleDelete">删除</el-button>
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
        <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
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
        <el-table-column label="预览" align="center" width="200" class-name="small-padding">
          <template slot-scope="scope">
            <span style="white-space: nowrap; display: inline-block;">
              <el-button v-if="hasContractPdf(scope.row)" size="small" type="text" icon="el-icon-view" style="padding: 0 4px; margin: 0;" @click="handlePreviewPdf(scope.row)">预览</el-button>
              <el-button v-if="canUploadContractPdf(scope.row)" size="small" type="text" icon="el-icon-upload2" style="padding: 0 4px; margin: 0;" @click="handleOpenPdfUpload(scope.row)">上传</el-button>
              <el-button v-if="hasContractPdf(scope.row)" size="small" type="text" icon="el-icon-download" style="padding: 0 4px; margin: 0;" @click="handleDownloadPdf(scope.row)">下载</el-button>
            </span>
          </template>
        </el-table-column>
        <el-table-column
          label="操作"
          align="center"
          header-align="center"
          width="140"
          class-name="apply-action-col small-padding fixed-width"
        >
          <template slot-scope="scope">
            <span style="white-space: nowrap; display: inline-block;">
              <el-button
                v-if="isAuditedStatus(scope.row.billStatus)"
                size="small"
                type="text"
                icon="el-icon-view"
                style="padding: 0 5px; margin: 0;"
                @click="handleView(scope.row)"
              >查看</el-button>
              <el-button
                v-if="isEditableStatus(scope.row.billStatus)"
                size="small"
                type="text"
                icon="el-icon-edit"
                style="padding: 0 5px; margin: 0;"
                @click="handleUpdate(scope.row)"
              >修改</el-button>
              <el-button
                v-if="isDeletableStatus(scope.row.billStatus)"
                size="small"
                type="text"
                icon="el-icon-delete"
                style="padding: 0 5px; margin: 0;"
                @click="handleDeleteRow(scope.row)"
              >删除</el-button>
            </span>
          </template>
        </el-table-column>
      </el-table>
      <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
        <div class="pagination-summary" />
        <pagination :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" :pager-count="7" @pagination="getList" />
      </div>
    </div>

    <ContractEditDialog v-if="editDialogMounted" v-show="open" />

    <!-- 与新增合同同壳：盖住右侧页面；上传/预览同一页；左侧菜单仍在壳外可点 -->
    <div v-show="pdfUpload.open" class="local-modal-mask contract-pdf-modal-mask">
      <div class="local-modal-content apply-modal-root-content contract-pdf-modal-content">
        <div class="modal-header">
          <div class="modal-title">{{ pdfModalTitle }}</div>
          <el-button size="small" class="close-btn" @click="closePdfUpload">关闭</el-button>
        </div>
        <div class="contract-pdf-modal-body">
          <div class="contract-pdf-layout">
            <aside class="contract-pdf-file-list">
              <div class="contract-pdf-file-list-title">附件</div>
              <div
                v-for="(file, idx) in pdfUpload.fileList"
                :key="(file.filePath || '') + '-' + idx"
                class="contract-pdf-file-item"
                :class="{ active: idx === pdfUpload.activeIndex }"
                @click="selectPdfFile(idx)"
              >
                <span class="contract-pdf-file-name" :title="file.fileName || 'contract.pdf'">{{ file.fileName || 'contract.pdf' }}</span>
                <i
                  v-if="canUploadContractPdf({ billStatus: pdfUpload.billStatus })"
                  class="el-icon-delete contract-pdf-file-del"
                  title="删除"
                  @click.stop="handleRemovePdfFile(file, idx)"
                />
              </div>
              <div v-if="!pdfUpload.fileList.length" class="contract-pdf-file-empty">暂无附件</div>
            </aside>
            <div class="contract-pdf-main">
              <template v-if="pdfUpload.mode === 'preview'">
                <iframe
                  v-if="pdfUpload.previewUrl"
                  class="contract-pdf-preview-frame"
                  :src="pdfUpload.previewUrl"
                  title="合同PDF预览"
                />
                <div v-else class="contract-pdf-preview-empty">暂无合同 PDF</div>
              </template>
              <template v-else>
                <el-row :gutter="0" class="list-toolbar apply-modal-toolbar contract-pdf-toolbar">
                  <div class="list-toolbar-left">
                    <el-button
                      type="primary"
                      size="small"
                      class="spd-btn spd-btn--primary"
                      icon="el-icon-check"
                      :loading="pdfUpload.isUploading"
                      @click="submitPdfUpload"
                    >确 定</el-button>
                  </div>
                </el-row>
                <el-upload
                  ref="pdfUpload"
                  class="contract-pdf-uploader"
                  drag
                  :limit="1"
                  accept=".pdf,application/pdf"
                  :headers="pdfUpload.headers"
                  :action="pdfUpload.url"
                  :disabled="pdfUpload.isUploading"
                  :auto-upload="false"
                  :before-upload="beforePdfUpload"
                  :on-progress="handlePdfUploadProgress"
                  :on-success="handlePdfUploadSuccess"
                  :on-error="handlePdfUploadError"
                  :on-exceed="handlePdfUploadExceed"
                >
                  <i class="el-icon-upload" />
                  <div class="el-upload__text">将 PDF 拖到此处，或<em>点击选择</em></div>
                  <div class="el-upload__tip" slot="tip">仅支持 PDF，单文件不超过 50MB；可多次上传追加</div>
                </el-upload>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import SelectSupplier from '@/components/SelectModel/SelectSupplier'
import { getToken } from '@/utils/auth'
import { listContract, getContract, addContract, updateContract, submitContract, delContract, uploadContractPdf, removeContractPdf } from '@/api/caigou/contract'

export default {
  name: 'PurchaseContract',
  components: {
    SelectSupplier,
    ContractEditDialog: () => import('./components/ContractEditDialog')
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
      single: true,
      multiple: true,
      open: false,
      editDialogMounted: false,
      title: '',
      formReadonly: false,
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
      form: this.emptyForm(),
      pdfUpload: {
        open: false,
        mode: 'upload',
        billNo: '',
        billStatus: '',
        fileList: [],
        activeIndex: 0,
        previewUrl: '',
        contractId: null,
        isUploading: false,
        headers: { Authorization: 'Bearer ' + getToken() },
        url: process.env.VUE_APP_BASE_API + '/common/upload'
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplierId: null,
        billStatus: '',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
    }
  },
  computed: {
    pdfModalTitle() {
      const billNo = this.pdfUpload.billNo || ''
      if (this.pdfUpload.mode === 'preview') {
        return billNo ? ('预览合同-' + billNo) : '预览合同'
      }
      return billNo ? ('上传合同-' + billNo) : '上传合同'
    },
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
    emptyForm() {
      return {
        id: null,
        billNo: '',
        contractType: 'renew',
        contractNo: '',
        contractName: '',
        contractAmt: undefined,
        supplierId: null,
        billDate: this.getEndDate(),
        contractStartDate: null,
        contractEndDate: null,
        bidNo: '',
        contactName: '',
        contactPhone: '',
        companyAddress: '',
        socialCreditCode: '',
        createByName: '',
        billStatus: '0',
        remark: ''
      }
    },
    prefetchEditDialog() {
      const run = () => {
        import('./components/ContractEditDialog').catch(() => {})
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
    isEditableStatus(status) {
      const s = String(status == null ? '' : status)
      return s === '0' || s === '1'
    },
    isAuditedStatus(status) {
      return String(status == null ? '' : status) === '2'
    },
    /** 仅未提交可上传 PDF；未审核/已审核隐藏上传 */
    canUploadContractPdf(row) {
      return String((row && row.billStatus) == null ? '' : row.billStatus) === '0'
    },
    /** 已审核不可删，与后端 deletePurchaseContractByIds 一致 */
    isDeletableStatus(status) {
      return String(status == null ? '' : status) !== '2'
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
      this.single = this.ids.length !== 1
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
        billStatus: '',
        dateQueryType: 'bill',
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
      this.getList()
    },
    resetForm() {
      this.form = this.emptyForm()
      const nick =
        (this.$store.getters.nickName) ||
        (this.$store.state.user && this.$store.state.user.nickName) ||
        ''
      this.form.createByName = nick
      this.detailList = []
      this.detailSelection = []
      this.dialogMaterialShow = false
    },
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true
        this.$nextTick(() => {
          requestAnimationFrame(() => { this.open = true })
        })
        return
      }
      this.open = true
    },
    cancel() {
      this.open = false
      this.dialogMaterialShow = false
      this.$nextTick(() => {
        requestAnimationFrame(() => { this.resetForm() })
      })
    },
    closeEditDialog() {
      this.cancel()
    },
    mapEntries(entries) {
      return (entries || []).map((e, idx) => ({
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
    },
    openEditForm(data, readonly) {
      const nick =
        data.createByName ||
        (this.$store.getters.nickName) ||
        (this.$store.state.user && this.$store.state.user.nickName) ||
        ''
      this.formReadonly = !!readonly
      this.form = {
        id: data.id || null,
        billNo: data.billNo || '',
        contractType: data.contractType || 'renew',
        contractNo: data.contractNo || '',
        contractName: data.contractName || '',
        contractAmt: data.contractAmt,
        supplierId: data.supplierId || null,
        billDate: data.billDate || this.getEndDate(),
        contractStartDate: data.contractStartDate || null,
        contractEndDate: data.contractEndDate || null,
        bidNo: data.bidNo || '',
        contactName: data.contactName || '',
        contactPhone: data.contactPhone || '',
        companyAddress: data.companyAddress || '',
        socialCreditCode: data.socialCreditCode || '',
        createByName: nick,
        billStatus: data.billStatus,
        remark: data.remark || ''
      }
      this.detailList = this.mapEntries(data.entryList)
      this.detailSelection = []
      this.dialogMaterialShow = false
      this.title = readonly ? '查看合同' : (data.id ? '修改合同' : '新增合同')
      this.showEditDialog()
    },
    handleAdd() {
      this.resetForm()
      this.formReadonly = false
      this.title = '新增合同'
      this.showEditDialog()
    },
    handleView(row) {
      if (!row || row.id == null) return
      getContract(row.id).then((res) => {
        const data = (res && res.data) || res || {}
        this.openEditForm(data, true)
      })
    },
    handleUpdate(row) {
      if (!row || row.id == null) return
      if (!this.isEditableStatus(row.billStatus)) {
        this.$modal.msgWarning('已审核的单据不可修改')
        return
      }
      getContract(row.id).then((res) => {
        const data = (res && res.data) || res || {}
        this.openEditForm(data, false)
      })
    },
    handleAddDetail() {
      if (!this.form.supplierId) {
        this.$message({ message: '请先选择供应商', type: 'warning' })
        return
      }
      this.dialogMaterialShow = true
    },
    closeMaterialDialog() {
      this.dialogMaterialShow = false
    },
    selectMaterialData(val) {
      const rows = Array.isArray(val) ? val : []
      rows.forEach((item) => {
        const material = item.material || item
        const materialId = material.id || item.id
        const exists = this.detailList.some((d) => d.materialId != null && d.materialId === materialId)
        if (exists) return
        this.detailList.push({
          materialId,
          materialCode: material.code || '',
          materialName: material.name || '',
          speci: material.speci || '',
          model: material.model || '',
          unit: (material.fdUnit && material.fdUnit.unitName) || material.unitName || '',
          unitPrice: item.unitPrice != null ? item.unitPrice : (material.price != null ? material.price : null),
          manufacturer: (material.fdFactory && material.fdFactory.factoryName) || material.factoryName || '',
          regNo: material.registerNo || '',
          regValidDate: material.periodDate || ''
        })
      })
      this.detailList.forEach((row, idx) => { row.index = idx + 1 })
    },
    onUnitPriceInput(row) {
      if (!row) return
      let v = row.unitPrice
      if (v === '' || v == null) {
        row.unitPrice = null
        return
      }
      v = String(v).replace(/[^\d.]/g, '')
      const parts = v.split('.')
      if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('')
      if (v === '' || v === '.') {
        row.unitPrice = v === '.' ? '0.' : null
        return
      }
      const num = Number(v)
      row.unitPrice = Number.isNaN(num) ? null : (v.endsWith('.') ? v : num)
    },
    handleDeleteDetail() {
      if (!this.detailSelection.length) {
        this.$message({ message: '请先勾选要删除的明细', type: 'warning' })
        return
      }
      const removeIds = new Set(this.detailSelection.map((r) => r.materialId).filter((id) => id != null))
      this.detailList = this.detailList
        .filter((r) => !removeIds.has(r.materialId))
        .map((r, idx) => ({ ...r, index: idx + 1 }))
      this.detailSelection = []
    },
    handleDetailSelectionChange(selection) {
      this.detailSelection = selection || []
    },
    buildSavePayload() {
      return {
        id: this.form.id || undefined,
        billNo: this.form.billNo || undefined,
        contractType: this.form.contractType || 'renew',
        contractNo: this.form.contractNo,
        contractName: this.form.contractName,
        contractAmt: this.form.contractAmt,
        supplierId: this.form.supplierId,
        billDate: this.form.billDate,
        contractStartDate: this.form.contractStartDate,
        contractEndDate: this.form.contractEndDate,
        bidNo: this.form.bidNo,
        contactName: this.form.contactName,
        contactPhone: this.form.contactPhone,
        companyAddress: this.form.companyAddress,
        socialCreditCode: this.form.socialCreditCode,
        remark: this.form.remark,
        entryList: (this.detailList || []).map((d, idx) => ({
          materialId: d.materialId,
          materialCode: d.materialCode,
          materialName: d.materialName,
          speci: d.speci,
          model: d.model,
          unitName: d.unit,
          unitPrice: d.unitPrice === '' || d.unitPrice == null ? null : Number(d.unitPrice),
          manufacturer: d.manufacturer,
          regNo: d.regNo,
          regValidDate: d.regValidDate,
          lineNo: idx + 1
        }))
      }
    },
    submitForm() {
      if (this.formReadonly) return
      if (this.form.id != null && !this.isEditableStatus(this.form.billStatus)) {
        this.$modal.msgWarning('已审核的单据不可修改')
        return
      }
      if (!this.form.supplierId) {
        this.$modal.msgError('请选择供应商')
        return
      }
      if (!this.form.contractNo) {
        this.$modal.msgError('请填写合同编号')
        return
      }
      if (this.form.contractAmt == null || this.form.contractAmt === '') {
        this.$modal.msgError('请填写合同金额')
        return
      }
      if (!this.form.contractStartDate || !this.form.contractEndDate) {
        this.$modal.msgError('请选择合同起止日期')
        return
      }
      if (!this.detailList || !this.detailList.length) {
        this.$modal.msgError('请添加合同明细')
        return
      }
      const payload = this.buildSavePayload()
      const isUpdate = this.form.id != null
      this.saving = true
      const req = isUpdate ? updateContract(payload) : addContract(payload)
      req
        .then((res) => {
          const data = (res && res.data) || res || {}
          if (data.id != null) this.form.id = data.id
          if (data.billNo) this.form.billNo = data.billNo
          this.$modal.msgSuccess(isUpdate ? '修改成功' : '新增成功')
          this.cancel()
          this.getList()
        })
        .finally(() => { this.saving = false })
    },
    handleBatchSubmit() {
      if (!this.ids.length) return
      this.$modal.confirm('确认提交选中的合同？').then(() => submitContract(this.ids)).then(() => {
        this.$modal.msgSuccess('提交成功')
        this.getList()
      }).catch(() => {})
    },
    handleDelete() {
      if (!this.ids.length) return
      this.$modal.confirm('确认删除选中的合同？').then(() => delContract(this.ids.join(','))).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    handleDeleteRow(row) {
      if (!row || row.id == null) return
      if (!this.isDeletableStatus(row.billStatus)) {
        this.$modal.msgWarning('已审核的单据不可删除')
        return
      }
      const billNo = row.billNo || row.id
      this.$modal.confirm('确认删除合同「' + billNo + '」？').then(() => delContract(String(row.id))).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    buildPdfPreviewUrl(filePath) {
      if (!filePath) return ''
      const path = String(filePath).trim()
      let url = path
      if (!/^https?:\/\//i.test(path)) {
        const base = (process.env.VUE_APP_BASE_API || '').replace(/\/$/, '')
        url = path.startsWith('/') ? (base + path) : (base + '/' + path)
      }
      // 默认打开 PDF 缩略图侧栏，缩放 125%
      if (!/#/.test(url)) url += '#navpanes=1&zoom=125'
      return url
    },
    normalizePdfFiles(row) {
      const list = []
      if (!row) return list
      if (row.pdfFiles) {
        try {
          const arr = typeof row.pdfFiles === 'string' ? JSON.parse(row.pdfFiles) : row.pdfFiles
          if (Array.isArray(arr)) {
            arr.forEach((item) => {
              if (!item) return
              const filePath = item.filePath || item.path || ''
              if (!filePath) return
              list.push({
                fileName: item.fileName || item.name || 'contract.pdf',
                filePath
              })
            })
          }
        } catch (e) { /* ignore */ }
      }
      if (!list.length && row.pdfFilePath) {
        list.push({
          fileName: row.pdfFileName || 'contract.pdf',
          filePath: row.pdfFilePath
        })
      }
      return list
    },
    hasContractPdf(row) {
      return this.normalizePdfFiles(row).length > 0
    },
    selectPdfFile(idx) {
      const list = this.pdfUpload.fileList || []
      if (idx < 0 || idx >= list.length) return
      this.pdfUpload.activeIndex = idx
      const file = list[idx]
      this.pdfUpload.previewUrl = this.buildPdfPreviewUrl(file && file.filePath)
    },
    handleRemovePdfFile(file, idx) {
      if (!file || !file.filePath || this.pdfUpload.contractId == null) return
      const name = file.fileName || 'contract.pdf'
      this.$modal.confirm('确认删除附件「' + name + '」？').then(() => {
        return removeContractPdf({
          id: this.pdfUpload.contractId,
          pdfFilePath: file.filePath
        })
      }).then((res) => {
        const detail = (res && res.data) || {
          id: this.pdfUpload.contractId,
          billNo: this.pdfUpload.billNo,
          pdfFiles: '[]'
        }
        const keepIdx = Math.max(0, (idx || 0) - 1)
        this.applyPdfModalFiles(detail, this.pdfUpload.mode || 'preview', false)
        const list = this.pdfUpload.fileList || []
        if (list.length) {
          const nextIdx = Math.min(keepIdx, list.length - 1)
          this.selectPdfFile(nextIdx)
        }
        this.$modal.msgSuccess('已删除附件')
        this.getList()
      }).catch(() => {})
    },
    applyPdfModalFiles(row, mode, preferLast) {
      if (!row || row.id == null) return
      const files = this.normalizePdfFiles(row)
      const active = files.length
        ? (preferLast ? files.length - 1 : Math.min(Math.max(this.pdfUpload.activeIndex, 0), files.length - 1))
        : -1
      this.pdfUpload.mode = mode
      this.pdfUpload.contractId = row.id
      this.pdfUpload.billNo = row.billNo || ''
      this.pdfUpload.billStatus = row.billStatus == null ? '' : String(row.billStatus)
      this.pdfUpload.fileList = files
      this.pdfUpload.activeIndex = active
      this.pdfUpload.previewUrl = active >= 0 ? this.buildPdfPreviewUrl(files[active].filePath) : ''
      this.pdfUpload.isUploading = false
      this.pdfUpload.headers = { Authorization: 'Bearer ' + getToken() }
      this.pdfUpload.open = true
      if (mode === 'upload') {
        this.$nextTick(() => {
          if (this.$refs.pdfUpload && this.$refs.pdfUpload.clearFiles) {
            this.$refs.pdfUpload.clearFiles()
          }
        })
      }
    },
    openPdfModal(row, mode) {
      if (!row || row.id == null) return
      // 先用列表行打开，再拉详情确保 pdf_files 完整
      this.applyPdfModalFiles(row, mode, false)
      getContract(row.id).then((res) => {
        const detail = (res && res.data) || row
        const keepMode = this.pdfUpload.mode || mode
        this.applyPdfModalFiles(detail, keepMode, false)
      }).catch(() => {})
    },
    handlePreviewPdf(row) {
      const files = this.normalizePdfFiles(row)
      if (!files.length) {
        this.$modal.msgWarning('尚未上传合同 PDF')
        return
      }
      this.openPdfModal(row, 'preview')
    },
    handleOpenPdfUpload(row) {
      if (!this.canUploadContractPdf(row)) {
        this.$modal.msgWarning('当前状态不可上传合同 PDF')
        return
      }
      this.openPdfModal(row, 'upload')
    },
    closePdfUpload() {
      this.pdfUpload.open = false
      this.pdfUpload.mode = 'upload'
      this.pdfUpload.isUploading = false
      this.pdfUpload.contractId = null
      this.pdfUpload.billNo = ''
      this.pdfUpload.billStatus = ''
      this.pdfUpload.fileList = []
      this.pdfUpload.activeIndex = 0
      this.pdfUpload.previewUrl = ''
      this.$nextTick(() => {
        if (this.$refs.pdfUpload && this.$refs.pdfUpload.clearFiles) {
          this.$refs.pdfUpload.clearFiles()
        }
      })
    },
    beforePdfUpload(file) {
      const name = (file && file.name) || ''
      const isPdf = /\.pdf$/i.test(name) || (file && file.type === 'application/pdf')
      if (!isPdf) {
        this.$modal.msgError('仅支持上传 PDF 格式合同文件')
        return false
      }
      const isLt50M = !file || file.size / 1024 / 1024 < 50
      if (!isLt50M) {
        this.$modal.msgError('上传文件大小不能超过 50MB')
        return false
      }
      return true
    },
    handlePdfUploadExceed() {
      this.$modal.msgWarning('一次只能上传一个 PDF 文件')
    },
    handlePdfUploadProgress() {
      this.pdfUpload.isUploading = true
    },
    handlePdfUploadError() {
      this.pdfUpload.isUploading = false
      this.$modal.msgError('PDF 上传失败')
    },
    handlePdfUploadSuccess(response) {
      this.pdfUpload.isUploading = false
      if (!response || response.code !== 200) {
        this.$modal.msgError((response && response.msg) || 'PDF 上传失败')
        if (this.$refs.pdfUpload && this.$refs.pdfUpload.clearFiles) {
          this.$refs.pdfUpload.clearFiles()
        }
        return
      }
      const filePath = response.fileName || response.url
      const fileName = response.originalFilename || response.newFileName || 'contract.pdf'
      if (!filePath) {
        this.$modal.msgError('未获取到上传文件路径')
        return
      }
      uploadContractPdf({
        id: this.pdfUpload.contractId,
        pdfFileName: fileName,
        pdfFilePath: filePath
      })
        .then((res) => {
          const detail = (res && res.data) || {
            id: this.pdfUpload.contractId,
            billNo: this.pdfUpload.billNo,
            pdfFileName: fileName,
            pdfFilePath: filePath,
            pdfFiles: JSON.stringify([{ fileName, filePath }])
          }
          // 以服务端 pdf_files 为准刷新左侧列表
          this.applyPdfModalFiles(detail, this.pdfUpload.mode || 'upload', true)
          this.$modal.msgSuccess('合同 PDF 上传成功')
          if (this.$refs.pdfUpload && this.$refs.pdfUpload.clearFiles) {
            this.$refs.pdfUpload.clearFiles()
          }
          this.getList()
        })
        .catch(() => {
          if (this.$refs.pdfUpload && this.$refs.pdfUpload.clearFiles) {
            this.$refs.pdfUpload.clearFiles()
          }
        })
    },
    submitPdfUpload() {
      const upload = this.$refs.pdfUpload
      if (!upload) return
      const files = (upload.uploadFiles || []).filter((f) => f && f.status !== 'success')
      if (!files.length) {
        this.$modal.msgWarning('请先选择 PDF 文件')
        return
      }
      upload.submit()
    },
    handleDownloadPdf(row) {
      const files = this.normalizePdfFiles(row)
      if (!files.length) {
        this.$modal.msgWarning('尚未上传合同 PDF')
        return
      }
      // 多文件时下载最近一份（列表字段 pdfFilePath）
      const path = row.pdfFilePath || files[files.length - 1].filePath
      this.$download.resource(path)
    }
  }
}
</script>

<style scoped>
.contract-pdf-modal-content {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.contract-pdf-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0;
  box-sizing: border-box;
  overflow: hidden;
}
.contract-pdf-layout {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  overflow: hidden;
}
.contract-pdf-file-list {
  width: 220px;
  flex: 0 0 220px;
  border-right: 1px solid #ebeef5;
  background: #f8fafc;
  overflow: auto;
  padding: 0 0 8px;
}
.contract-pdf-file-list-title {
  padding: 10px 12px 6px;
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
}
.contract-pdf-file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px 8px 12px;
  font-size: 13px;
  color: #303133;
  cursor: pointer;
  line-height: 1.4;
}
.contract-pdf-file-item:hover {
  background: #eef2ff;
}
.contract-pdf-file-item.active {
  background: #dbeafe;
  color: #1d4ed8;
  font-weight: 600;
}
.contract-pdf-file-name {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.contract-pdf-file-del {
  flex: 0 0 auto;
  color: #909399;
  font-size: 14px;
  padding: 2px;
}
.contract-pdf-file-del:hover {
  color: #f56c6c;
}
.contract-pdf-file-empty {
  padding: 16px 12px;
  color: #909399;
  font-size: 13px;
}
.contract-pdf-main {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 14px 14px;
  box-sizing: border-box;
  overflow: hidden;
}
.contract-pdf-toolbar {
  flex: 0 0 auto;
  margin-bottom: 10px;
}
.contract-pdf-uploader {
  flex: 1 1 auto;
  min-height: 0;
}
.contract-pdf-uploader >>> .el-upload,
.contract-pdf-uploader >>> .el-upload-dragger {
  width: 100%;
}
.contract-pdf-uploader >>> .el-upload-dragger {
  height: 220px;
}
.contract-pdf-preview-frame {
  flex: 1 1 auto;
  width: 100%;
  min-height: 0;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  background: #f5f7fa;
}
.contract-pdf-preview-empty {
  flex: 1 1 auto;
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
}
</style>
