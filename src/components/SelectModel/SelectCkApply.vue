<template>
  <div
    v-show="show"
    class="local-modal-mask material-filter-mask ck-apply-select-mask"
    :class="{
      'material-filter-mask--nested': nested,
      'ck-apply-select-full-modal': !nested
    }"
  >
    <div
      class="local-modal-content material-filter-modal"
      :class="{
        'material-filter-modal--nested': nested,
        'apply-inbound-nested-modal': nested
      }"
    >
      <div class="modal-header">
        <div class="modal-title">{{ modalTitle }}</div>
        <el-button size="small" @click="handleClose" class="close-btn">关闭</el-button>
      </div>
      <el-form
        :model="queryParams"
        ref="queryForm"
        v-show="showSearch"
        label-width="70px"
        size="small"
        class="modal-form-compact material-filter-form ck-apply-select-form"
        hide-required-asterisk
        @submit.native.prevent
      >
        <div class="form-fields-container list-query-panel apply-modal-query-panel">
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-first" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="出库单号" prop="billNo">
                <el-input
                  v-model="queryParams.billNo"
                  placeholder="出库单号"
                  clearable
                  size="small"
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="仓库" prop="warehouseId">
                <SelectWarehouse v-model="queryParams.warehouseId" :value2="warehouseLocked" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="供应商" prop="supplierId">
                <SelectSupplier v-model="queryParams.supplierId" :value2="supplierLocked" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-second" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="科室" prop="departmentId">
                <SelectDepartment v-model="queryParams.departmentId" :value2="departmentLocked" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="耗材" prop="materialId">
                <SelectMaterial v-model="queryParams.materialId" />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <el-row :gutter="0" class="list-toolbar apply-modal-toolbar">
          <div class="list-toolbar-left">
            <span class="apply-modal-detail-title">出库单信息</span>
            <el-button
              type="primary"
              size="small"
              class="spd-btn spd-btn--primary"
              icon="el-icon-search"
              @click="handleQuery"
            >搜索</el-button>
            <el-button
              size="small"
              class="spd-btn spd-btn--secondary"
              icon="el-icon-refresh"
              @click="resetQuery"
            >重置</el-button>
            <el-button size="small" @click="handleClose">取 消</el-button>
            <el-button
              type="primary"
              size="small"
              class="spd-btn spd-btn--primary"
              icon="el-icon-check"
              :disabled="refSheetConfirmDisabled"
              :title="refSheetConfirmDisabled ? '当前页签仅供查阅，不能带入' : ''"
              @click="checkBtn"
            >确 定</el-button>
          </div>
        </el-row>

        <el-tabs v-model="queryParams.params.docRefSheet" class="wh-apply-ck-tabs" @tab-click="onDocRefSheetTabClick">
          <el-tab-pane label="未引用" name="none" />
          <el-tab-pane label="部分引用" name="partial" />
          <el-tab-pane label="全部引用" name="full" />
          <el-tab-pane name="lineVoid">
            <span slot="label" title="已引用一部分后，对剩余未引用数量做明细作废">部分作废</span>
          </el-tab-pane>
          <el-tab-pane label="全部作废" name="wholeVoid" />
          <el-tab-pane label="全部单据" name="all" />
        </el-tabs>

        <div
          v-if="nested"
          class="apply-table-panel"
          ref="filterTablePanel"
        >
          <el-table
            ref="singleTable"
            v-loading="loading"
            class="table-compact apply-main-table"
            :data="warehouseList"
            :row-class-name="warehouseListIndex"
            @selection-change="handleSelectionChange"
            :height="filterTableHeight"
            border
            stripe
          >
            <el-table-column type="selection" width="60" align="center" class-name="apply-select-col" header-cell-class-name="apply-select-col" />
            <el-table-column label="序号" align="center" prop="index" width="80" min-width="80" show-overflow-tooltip resizable />
            <el-table-column
              label="出库单号"
              align="center"
              prop="billNo"
              width="180"
              show-overflow-tooltip
              resizable
              sortable
              :sort-method="(a, b) => sortByStr(a, b, 'billNo')"
            >
              <template slot-scope="scope">
                <span>{{ scope.row.billNo || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="科室" align="left" header-align="center" prop="department.name" width="160" show-overflow-tooltip resizable />
            <el-table-column
              label="制单日期"
              align="center"
              prop="billDate"
              width="140"
              show-overflow-tooltip
              resizable
              sortable
              :sort-method="(a, b) => sortByDate(a, b, 'billDate')"
            >
              <template slot-scope="scope">
                <span v-if="scope.row.billDate">{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable />
            <el-table-column label="金额" align="center" prop="totalAmount" width="110" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency }}</span>
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="引用状态" align="center" prop="docRefStatus" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <el-tag v-if="scope.row.docRefStatus === 'NONE'" type="info" size="mini">未引用</el-tag>
                <el-tag v-else-if="scope.row.docRefStatus === 'PARTIAL'" type="warning" size="mini">部分引用</el-tag>
                <el-tag v-else-if="scope.row.docRefStatus === 'FULL'" type="success" size="mini">全部引用</el-tag>
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="单据状态" align="center" prop="billStatus" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus" />
              </template>
            </el-table-column>
            <el-table-column
              label="审核日期"
              align="center"
              prop="auditDate"
              width="120"
              show-overflow-tooltip
              resizable
              sortable
              :sort-method="(a, b) => sortByDate(a, b, 'auditDate')"
            >
              <template slot-scope="scope">
                <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d}') }}</span>
                <span v-else>--</span>
              </template>
            </el-table-column>
            <el-table-column label="详情" align="center" width="80" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <el-popover
                  placement="left-start"
                  trigger="hover"
                  :open-delay="120"
                  :close-delay="120"
                  popper-class="ck-apply-detail-popover"
                  @show="loadBillDetail(scope.row)"
                >
                  <div v-loading="isDetailLoading(scope.row)" class="ck-apply-detail-popover__body">
                    <table class="ck-apply-detail-table" cellspacing="0" cellpadding="0">
                      <thead>
                        <tr>
                          <th>序号</th>
                          <th>产品编码</th>
                          <th>产品名称</th>
                          <th>数量</th>
                          <th>单价</th>
                          <th>批号</th>
                          <th>生产日期</th>
                          <th>效期</th>
                          <th>批次</th>
                          <th>生产厂家</th>
                          <th>供应商</th>
                          <th>已引用</th>
                          <th>可引用</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr v-for="(entry, idx) in getDetailEntries(scope.row)" :key="entry.id || idx">
                          <td>{{ idx + 1 }}</td>
                          <td>{{ (entry.material && entry.material.code) || '--' }}</td>
                          <td class="is-name">{{ (entry.material && entry.material.name) || '--' }}</td>
                          <td>{{ entry.qty != null ? entry.qty : '--' }}</td>
                          <td>{{ entry.unitPrice != null ? entry.unitPrice : '--' }}</td>
                          <td>{{ entry.batchNumber || entry.batchCode || '--' }}</td>
                          <td>{{ formatDetailDate(entry.beginTime || entry.beginDate) }}</td>
                          <td>{{ formatDetailDate(entry.endTime || entry.endDate) }}</td>
                          <td>{{ entry.batchNo || '--' }}</td>
                          <td class="is-name">{{ (entry.material && entry.material.fdFactory && entry.material.fdFactory.factoryName) || '--' }}</td>
                          <td class="is-name">{{ (entry.supplier && entry.supplier.name) || '--' }}</td>
                          <td>{{ entry.srcRefedQty != null ? entry.srcRefedQty : '--' }}</td>
                          <td>{{ entry.srcRefableQty != null ? entry.srcRefableQty : '--' }}</td>
                        </tr>
                        <tr v-if="!getDetailEntries(scope.row).length && !isDetailLoading(scope.row)">
                          <td colspan="13">暂无明细</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <el-button slot="reference" type="text" class="ck-apply-detail-link">详情</el-button>
                </el-popover>
              </template>
            </el-table-column>
          </el-table>

          <div class="apply-pagination-wrap" ref="filterPaginationWrap">
            <pagination
              class="modal-entry-pagination"
              :total="total"
              :page.sync="queryParams.pageNum"
              :limit.sync="queryParams.pageSize"
              :hide-on-single-page="false"
              @pagination="handlePagination"
            />
          </div>
        </div>

        <div v-else class="modal-detail-section apply-modal-table-panel">
          <div class="table-wrapper">
            <el-table
              ref="singleTable"
              v-loading="loading"
              class="apply-detail-table"
              :data="warehouseList"
              :row-class-name="warehouseListIndex"
              @selection-change="handleSelectionChange"
              height="calc(55vh)"
              border
            >
              <el-table-column type="selection" width="60" align="center" class-name="apply-select-col" header-cell-class-name="apply-select-col" />
              <el-table-column label="序号" align="center" prop="index" width="80" min-width="80" show-overflow-tooltip resizable />
              <el-table-column
                label="出库单号"
                align="center"
                prop="billNo"
                width="180"
                show-overflow-tooltip
                resizable
                sortable
                :sort-method="(a, b) => sortByStr(a, b, 'billNo')"
              >
                <template slot-scope="scope">
                  <span>{{ scope.row.billNo || '--' }}</span>
                </template>
              </el-table-column>
              <el-table-column label="科室" align="left" header-align="center" prop="department.name" width="160" show-overflow-tooltip resizable />
              <el-table-column
                label="制单日期"
                align="center"
                prop="billDate"
                width="140"
                show-overflow-tooltip
                resizable
                sortable
                :sort-method="(a, b) => sortByDate(a, b, 'billDate')"
              >
                <template slot-scope="scope">
                  <span v-if="scope.row.billDate">{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
                  <span v-else>--</span>
                </template>
              </el-table-column>
              <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable />
              <el-table-column label="金额" align="center" prop="totalAmount" width="110" show-overflow-tooltip resizable>
                <template slot-scope="scope">
                  <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency }}</span>
                  <span v-else>--</span>
                </template>
              </el-table-column>
              <el-table-column label="引用状态" align="center" prop="docRefStatus" width="100" show-overflow-tooltip resizable>
                <template slot-scope="scope">
                  <el-tag v-if="scope.row.docRefStatus === 'NONE'" type="info" size="mini">未引用</el-tag>
                  <el-tag v-else-if="scope.row.docRefStatus === 'PARTIAL'" type="warning" size="mini">部分引用</el-tag>
                  <el-tag v-else-if="scope.row.docRefStatus === 'FULL'" type="success" size="mini">全部引用</el-tag>
                  <span v-else>--</span>
                </template>
              </el-table-column>
              <el-table-column label="单据状态" align="center" prop="billStatus" width="100" show-overflow-tooltip resizable>
                <template slot-scope="scope">
                  <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus" />
                </template>
              </el-table-column>
              <el-table-column
                label="审核日期"
                align="center"
                prop="auditDate"
                width="120"
                show-overflow-tooltip
                resizable
                sortable
                :sort-method="(a, b) => sortByDate(a, b, 'auditDate')"
              >
                <template slot-scope="scope">
                  <span v-if="scope.row.auditDate">{{ parseTime(scope.row.auditDate, '{y}-{m}-{d}') }}</span>
                  <span v-else>--</span>
                </template>
              </el-table-column>
              <el-table-column label="详情" align="center" width="80" show-overflow-tooltip resizable>
                <template slot-scope="scope">
                  <el-popover
                    placement="left-start"
                    trigger="hover"
                    :open-delay="120"
                    :close-delay="120"
                    popper-class="ck-apply-detail-popover"
                    @show="loadBillDetail(scope.row)"
                  >
                    <div v-loading="isDetailLoading(scope.row)" class="ck-apply-detail-popover__body">
                      <table class="ck-apply-detail-table" cellspacing="0" cellpadding="0">
                        <thead>
                          <tr>
                            <th>序号</th>
                            <th>产品编码</th>
                            <th>产品名称</th>
                            <th>数量</th>
                            <th>单价</th>
                            <th>批号</th>
                            <th>生产日期</th>
                            <th>效期</th>
                            <th>批次</th>
                            <th>生产厂家</th>
                            <th>供应商</th>
                            <th>已引用</th>
                            <th>可引用</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="(entry, idx) in getDetailEntries(scope.row)" :key="entry.id || idx">
                            <td>{{ idx + 1 }}</td>
                            <td>{{ (entry.material && entry.material.code) || '--' }}</td>
                            <td class="is-name">{{ (entry.material && entry.material.name) || '--' }}</td>
                            <td>{{ entry.qty != null ? entry.qty : '--' }}</td>
                            <td>{{ entry.unitPrice != null ? entry.unitPrice : '--' }}</td>
                            <td>{{ entry.batchNumber || entry.batchCode || '--' }}</td>
                            <td>{{ formatDetailDate(entry.beginTime || entry.beginDate) }}</td>
                            <td>{{ formatDetailDate(entry.endTime || entry.endDate) }}</td>
                            <td>{{ entry.batchNo || '--' }}</td>
                            <td class="is-name">{{ (entry.material && entry.material.fdFactory && entry.material.fdFactory.factoryName) || '--' }}</td>
                            <td class="is-name">{{ (entry.supplier && entry.supplier.name) || '--' }}</td>
                            <td>{{ entry.srcRefedQty != null ? entry.srcRefedQty : '--' }}</td>
                            <td>{{ entry.srcRefableQty != null ? entry.srcRefableQty : '--' }}</td>
                          </tr>
                          <tr v-if="!getDetailEntries(scope.row).length && !isDetailLoading(scope.row)">
                            <td colspan="13">暂无明细</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <el-button slot="reference" type="text" class="ck-apply-detail-link">详情</el-button>
                  </el-popover>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <div class="apply-pagination-wrap">
            <pagination
              :total="total"
              :page.sync="queryParams.pageNum"
              :limit.sync="queryParams.pageSize"
              @pagination="handlePagination"
            />
          </div>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script>
import SelectMaterial from '@/components/SelectModel/SelectMaterial'
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse'
import SelectDepartment from '@/components/SelectModel/SelectDepartment'
import { listOutWarehouse, getOutWarehouse } from '@/api/warehouse/outWarehouse'
import { DOC_REF_STATUS_OPTIONS, DOC_REF_SHEET_DEFAULT, isDocRefSheetViewOnly } from '@/utils/docRefStatus'

export default {
  name: 'SelectCkApply',
  dicts: ['biz_status'],
  components: { SelectMaterial, SelectWarehouse, SelectDepartment },
  props: {
    DialogComponentShow: Boolean,
    warehouseValue: [Number, String],
    departmentValue: [Number, String],
    materialValue: [Number, String],
    nested: {
      type: Boolean,
      default: false
    },
    modalTitle: {
      type: String,
      default: '出库单'
    },

    /** 引用通道：RK_TO_CK / RK_TO_TH / CK_TO_TK / TK_TO_TH 等，写入 params.docRefType */
    docRefType: {
      type: String,
      default: null
    }
  },
  data() {
    return {
      docRefStatusOptions: DOC_REF_STATUS_OPTIONS,
      show: false,
      loading: false,
      selectRow: [],
      showSearch: true,
      total: 0,
      warehouseList: [],
      detailCache: {},
      filterTableHeight: 400,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        applyBillNo: null,
        warehouseId: null,
        supplierId: null,
        departmentId: null,
        materialId: null,
        params: { docRefSheet: DOC_REF_SHEET_DEFAULT }
      },
      form: {}
    }
  },
  computed: {
    refSheetConfirmDisabled() {
      const sheet = this.queryParams.params && this.queryParams.params.docRefSheet
      return isDocRefSheetViewOnly(sheet)
    },
    warehouseLocked() {
      return this.hasDimValue(this.warehouseValue)
    },
    supplierLocked() {
      return this.hasDimValue(this.supplierValue)
    },
    departmentLocked() {
      return this.hasDimValue(this.departmentValue)
    }
  },
  mounted() {
    this.syncOpenFromProp()
    if (this.nested) {
      window.addEventListener('resize', this.onFilterWindowResize)
    }
  },
  beforeDestroy() {
    if (this.nested) {
      window.removeEventListener('resize', this.onFilterWindowResize)
    }
  },
  watch: {
    DialogComponentShow(val) {
      if (val) {
        this.syncOpenFromProp()
      } else {
        this.show = false
      }
    }
  },
  methods: {
    hasDimValue(v) {
      return v != null && v !== '' && !(typeof v === 'string' && String(v).trim() === '')
    },
    onDocRefSheetTabClick() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    syncOpenFromProp() {
      this.show = !!this.DialogComponentShow
      this.queryParams.warehouseId = this.warehouseValue
      this.queryParams.supplierId = this.supplierValue
      this.queryParams.departmentId = this.departmentValue
      this.queryParams.materialId = this.materialValue
      if (this.show) {
        this.selectRow = []
        this.detailCache = {}
        this.queryParams.params = this.queryParams.params || {}
        this.queryParams.params.docRefSheet = DOC_REF_SHEET_DEFAULT
        this.queryParams.params.docRefType = this.docRefType || null
        this.getList()
        if (this.nested) {
          this.$nextTick(() => this.updateFilterTableHeight())
        }
      }
    },
    getList() {
      this.queryParams.params = this.queryParams.params || {}
      this.queryParams.params.docRefType = this.docRefType || null
      const sid = this.queryParams.supplierId != null && this.queryParams.supplierId !== ''
        ? this.queryParams.supplierId
        : this.supplierValue
      this.queryParams.supplerId = sid != null && sid !== '' ? sid : null
      this.queryParams.billType = '201'
      this.queryParams.billStatus = '2'
      this.loading = true
      listOutWarehouse(this.queryParams)
        .then(response => {
          this.warehouseList = response.rows || []
          this.total = response.total != null ? Number(response.total) : 0
          this.loading = false
          if (this.nested) {
            this.$nextTick(() => this.updateFilterTableHeight())
          }
        })
        .catch(() => {
          this.loading = false
        })
    },
    handlePagination({ page, limit }) {
      if (page != null) this.queryParams.pageNum = page
      if (limit != null) this.queryParams.pageSize = limit
      this.getList()
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.pageNum = 1
      this.queryParams.pageSize = 10
      this.queryParams.params = this.queryParams.params || {}
      this.queryParams.params.docRefSheet = DOC_REF_SHEET_DEFAULT
      this.queryParams.params.docRefType = this.docRefType || null
      this.queryParams.warehouseId = this.warehouseValue
      this.queryParams.departmentId = this.departmentValue
      this.queryParams.materialId = this.materialValue
      this.handleQuery()
    },
    handleSelectionChange(val) {
      this.selectRow = val || []
    },
    handleClose() {
      this.show = false
      this.$emit('closeDialog')
    },
    checkBtn() {
      if (this.refSheetConfirmDisabled) {
        this.$message({ message: '当前页签仅供查阅，不能带入', type: 'warning' })
        return
      }
      if (!this.selectRow || !this.selectRow.length) {
        this.$message({ message: '请先选择数据', type: 'warning' })
        return
      }
      this.$emit('selectData', this.selectRow)
      this.handleClose()
    },
    warehouseListIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1
    },
    detailCacheKey(row) {
      return row && row.id != null ? String(row.id) : ''
    },
    getDetailEntries(row) {
      const key = this.detailCacheKey(row)
      const cache = key && this.detailCache[key]
      return (cache && cache.list) || []
    },
    isDetailLoading(row) {
      const key = this.detailCacheKey(row)
      const cache = key && this.detailCache[key]
      return !!(cache && cache.loading)
    },
    formatDetailDate(val) {
      if (!val) return '--'
      return this.parseTime(val, '{y}-{m}-{d}') || '--'
    },
    loadBillDetail(row) {
      const key = this.detailCacheKey(row)
      if (!key) return
      const cached = this.detailCache[key]
      if (cached && (cached.loading || cached.loaded)) return
      this.$set(this.detailCache, key, { loading: true, loaded: false, list: [] })
      getOutWarehouse(row.id).then(response => {
        const list = (response.data && response.data.stkIoBillEntryList) || []
        this.$set(this.detailCache, key, { loading: false, loaded: true, list })
      }).catch(() => {
        this.$set(this.detailCache, key, { loading: false, loaded: true, list: [] })
      })
    },
    sortByStr(a, b, field) {
      const va = (a && a[field] != null) ? String(a[field]) : ''
      const vb = (b && b[field] != null) ? String(b[field]) : ''
      return va.localeCompare(vb, 'zh-CN')
    },
    sortByDate(a, b, field) {
      const ta = a && a[field] ? new Date(a[field]).getTime() : 0
      const tb = b && b[field] ? new Date(b[field]).getTime() : 0
      if (Number.isNaN(ta) && Number.isNaN(tb)) return 0
      if (Number.isNaN(ta)) return 1
      if (Number.isNaN(tb)) return -1
      return ta - tb
    },
    onFilterWindowResize() {
      this.updateFilterTableHeight()
    },
    updateFilterTableHeight() {
      if (!this.nested || !this.show) return
      const run = () => {
        const panel = this.$refs.filterTablePanel
        const pagWrap = this.$refs.filterPaginationWrap
        if (!panel || !panel.getBoundingClientRect) return
        const panelH = panel.clientHeight || panel.getBoundingClientRect().height
        if (!panelH) return
        const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8
        const next = Math.floor(panelH - pagH)
        const height = Math.max(200, next)
        if (Math.abs(this.filterTableHeight - height) >= 2) {
          this.filterTableHeight = height
        }
        this.$nextTick(() => {
          const table = this.$refs.singleTable
          if (table && table.doLayout) table.doLayout()
        })
      }
      this.$nextTick(run)
      requestAnimationFrame(run)
      ;[50, 120, 300].forEach((ms) => setTimeout(run, ms))
    }
  }
}
</script>

<style scoped>
.local-modal-mask {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 2000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

.ck-apply-select-full-modal.local-modal-mask {
  position: fixed;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.4);
  z-index: 3000;
}

.local-modal-content {
  background: #fff;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-bottom: 1px solid #EBEEF5;
  background: #EBEEF5;
  flex-shrink: 0;
  min-height: 40px;
}

.modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}

.close-btn {
  border: none;
  background: transparent;
}

.close-btn:hover {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

::v-deep .apply-modal-field--standard .el-input,
::v-deep .apply-modal-field--standard .el-select {
  width: 140px !important;
  max-width: 140px !important;
}

::v-deep .apply-modal-field--standard .el-select .el-input {
  width: 100% !important;
  max-width: 100% !important;
}
</style>

<style lang="scss">
.ck-apply-select-mask.material-filter-mask--nested {
  position: absolute;
  z-index: 3100;
}

.ck-apply-select-mask.material-filter-mask--nested .local-modal-content.material-filter-modal--nested {
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

.ck-apply-select-mask .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.ck-apply-select-mask.material-filter-mask--nested .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ck-apply-select-mask .local-modal-content .apply-modal-query-panel {
  margin-top: 0;
  margin-bottom: 0;
  flex-shrink: 0;
  padding: 6px 8px;
  border-radius: 0;
  border-left: none;
  border-right: none;
  border-top: 1px solid #e8ecf1;
  border-bottom: 1px solid #e8ecf1;
  box-sizing: border-box;
}

.ck-apply-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row {
  gap: 6px;
  margin-bottom: 4px;
}

.ck-apply-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row:last-child {
  margin-bottom: 0;
}

.ck-apply-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
}

.ck-apply-select-mask .local-modal-content .apply-modal-toolbar.list-toolbar {
  flex: 0 0 auto;
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
  box-sizing: border-box;
}

.ck-apply-select-mask .local-modal-content .apply-modal-toolbar.list-toolbar .list-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.ck-apply-select-mask .apply-modal-detail-title {
  margin-right: 12px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 32px;
}

.ck-apply-select-mask.material-filter-mask--nested .material-filter-form.modal-form-compact > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ck-apply-select-mask.material-filter-mask--nested .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.ck-apply-select-mask.material-filter-mask--nested .apply-table-panel .apply-pagination-wrap {
  flex: 0 0 auto;
  border-top: 1px solid #EBEEF5;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 4px 8px;
  box-sizing: border-box;
}

.ck-apply-select-mask.material-filter-mask--nested .apply-table-panel .apply-pagination-wrap .pagination-container {
  padding: 0 !important;
  margin: 0 !important;
  background: transparent;
}

.ck-apply-select-mask.material-filter-mask--nested .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  overflow: auto !important;
}

/* 出库单详情：蓝色小浮层（效果图样式） */
.ck-apply-detail-link.el-button--text {
  color: #409EFF !important;
  padding: 0 !important;
}

.ck-apply-detail-popover.el-popover,
.ck-apply-detail-popover {
  background: #409EFF !important;
  border: 1px solid #409EFF !important;
  color: #fff !important;
  padding: 12px !important;
  min-width: 980px !important;
  max-width: 1180px !important;
  z-index: 4000 !important;
  box-shadow: 0 6px 18px rgba(64, 158, 255, 0.38) !important;
}

.ck-apply-detail-popover .popper__arrow::after {
  border-left-color: #409EFF !important;
  border-right-color: #409EFF !important;
  border-top-color: #409EFF !important;
  border-bottom-color: #409EFF !important;
}

.ck-apply-detail-popover .ck-apply-detail-popover__body {
  min-height: 64px;
  max-height: 360px;
  overflow: auto;
}

.ck-apply-detail-popover .ck-apply-detail-table {
  width: 100%;
  border-collapse: collapse;
  color: #fff;
  font-size: 13px;
  line-height: 1.45;
}

.ck-apply-detail-popover .ck-apply-detail-table th,
.ck-apply-detail-popover .ck-apply-detail-table td {
  border: 1px solid rgba(255, 255, 255, 0.85);
  padding: 8px 10px;
  white-space: nowrap;
  text-align: center;
  vertical-align: middle;
}

.ck-apply-detail-popover .ck-apply-detail-table th {
  font-weight: 600;
  background: rgba(255, 255, 255, 0.08);
}

.ck-apply-detail-popover .ck-apply-detail-table td.is-name {
  text-align: left;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ck-apply-detail-popover .el-loading-mask {
  background-color: rgba(64, 158, 255, 0.55);
}
</style>
