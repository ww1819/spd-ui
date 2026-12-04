<template>
  <div class="app-container list-page contract-page" :class="{ 'is-modal-open': open }">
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
        <el-table-column label="合同编号" align="center" prop="contractNo" min-width="140" show-overflow-tooltip resizable />
        <el-table-column label="合同金额" align="center" prop="contractAmt" min-width="120" show-overflow-tooltip resizable>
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
        <el-table-column label="预览" align="center" width="80" class-name="small-padding">
          <template slot-scope="scope">
            <el-button size="small" type="text" icon="el-icon-view" style="padding: 0 5px; margin: 0;" @click="handleView(scope.row)">预览</el-button>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" width="140" fixed="right" class-name="apply-action-col small-padding fixed-width">
          <template slot-scope="scope">
            <span style="white-space: nowrap; display: inline-block;">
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
  </div>
</template>

<script>
import SelectSupplier from '@/components/SelectModel/SelectSupplier'
import { listContract, getContract, addContract, updateContract, submitContract, delContract } from '@/api/caigou/contract'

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
      form: this.emptyForm(),
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplierId: null,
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
    }
  }
}
</script>
