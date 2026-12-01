<template>
  <div
    v-show="show"
    class="local-modal-mask material-filter-mask inventory-select-mask"
    :class="{
      'material-filter-mask--nested': nested,
      'inventory-select-full-modal': !nested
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
        class="modal-form-compact material-filter-form inventory-select-form"
        hide-required-asterisk
        @submit.native.prevent
      >
        <div class="form-fields-container list-query-panel apply-modal-query-panel">
          <el-row :gutter="0" class="apply-modal-form-row apply-modal-row-first" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="仓库" prop="warehouseId">
                <SelectWarehouse v-model="queryParams.warehouseId" :value2="isShow" />
              </el-form-item>
            </el-col>
            <el-col v-if="!hideSupplierQuery" class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="供应商" prop="supplierId">
                <SelectSupplier v-model="queryParams.supplierId" :value2="false" />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="入库批次号" prop="batchNo" label-width="84px">
                <el-input
                  v-model="queryParams.batchNo"
                  placeholder="入库批次号"
                  clearable
                  size="small"
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
            </el-col>
            <el-col v-if="hideSupplierQuery" class="apply-modal-field apply-modal-field--standard" />
          </el-row>
          <el-row v-if="isMaterialLocked" :gutter="0" class="apply-modal-form-row" type="flex">
            <el-col>
              <span class="inventory-lock-hint">仅显示当前行耗材（产品档案）的库存，其它耗材已过滤</span>
            </el-col>
          </el-row>
          <el-row v-else :gutter="0" class="apply-modal-form-row apply-modal-row-second" type="flex">
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="产品名称" prop="materialName">
                <el-input
                  v-model="queryParams.materialName"
                  placeholder="产品名称"
                  clearable
                  size="small"
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="规格" prop="materialSpeci">
                <el-input
                  v-model="queryParams.materialSpeci"
                  placeholder="规格或首字母"
                  clearable
                  size="small"
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
            </el-col>
            <el-col class="apply-modal-field apply-modal-field--standard">
              <el-form-item label="型号" prop="materialModel">
                <el-input
                  v-model="queryParams.materialModel"
                  placeholder="型号"
                  clearable
                  size="small"
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <el-row :gutter="0" class="list-toolbar apply-modal-toolbar">
          <div class="list-toolbar-left">
            <span class="apply-modal-detail-title">库存明细信息</span>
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
            <el-button
              size="small"
              class="spd-btn spd-btn--secondary"
              icon="el-icon-close"
              @click="handleClose"
            >取消</el-button>
            <el-button
              type="primary"
              size="small"
              class="spd-btn spd-btn--primary"
              icon="el-icon-check"
              @click="checkBtn"
            >确 定</el-button>
          </div>
        </el-row>

        <div
          v-if="nested"
          class="apply-table-panel"
          ref="filterTablePanel"
        >
          <el-table
            ref="singleTable"
            v-loading="loading"
            class="table-compact apply-main-table"
            :data="inventoryList"
            :row-class-name="inventoryIndex"
            @selection-change="handleSelectionChange"
            @row-dblclick="handleRowDblclick"
            :height="filterTableHeight"
            border
            stripe
          >
            <el-table-column type="selection" width="60" align="center" class-name="apply-select-col" header-cell-class-name="apply-select-col" />
            <el-table-column label="序号" align="center" width="60" min-width="60" show-overflow-tooltip resizable class-name="apply-index-col" header-cell-class-name="apply-index-col">
              <template slot-scope="scope">
                {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
              </template>
            </el-table-column>
            <el-table-column label="产品编码" align="center" prop="material.code" width="130" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.code')" />
            <el-table-column label="产品名称" align="left" header-align="center" prop="material.name" width="180" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.name')" class-name="detail-col-left" header-cell-class-name="detail-col-left" />
            <el-table-column label="规格" align="left" header-align="center" prop="material.speci" width="140" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.speci')" class-name="detail-col-left" header-cell-class-name="detail-col-left" />
            <el-table-column label="型号" align="center" prop="material.model" width="120" show-overflow-tooltip resizable />
            <el-table-column label="单位" align="center" prop="material.fdUnit.unitName" width="80" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.fdUnit.unitName')" />
            <el-table-column label="库存数量" align="center" prop="qty" width="100" show-overflow-tooltip resizable sortable />
            <el-table-column label="单价" align="center" width="100" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByArchivePrice(a,b)">
              <template slot-scope="scope">
                <span>{{ archivePrice(scope.row) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产批号" align="center" prop="batchNumber" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchField(scope.row, 'batchNumber') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="有效期" align="center" prop="endTime" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchDate(scope.row, 'endTime') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产日期" align="center" prop="beginTime" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchDate(scope.row, 'beginTime') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产厂家" align="left" header-align="center" width="150" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.fdFactory.factoryName')" class-name="detail-col-left" header-cell-class-name="detail-col-left">
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdFactory && scope.row.material.fdFactory.factoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="供应商" align="left" header-align="center" prop="supplier.name" width="150" show-overflow-tooltip resizable class-name="detail-col-left" header-cell-class-name="detail-col-left" />
            <el-table-column label="注册证号" align="center" prop="material.registerNo" width="160" show-overflow-tooltip resizable />
            <el-table-column label="包装规格" align="center" prop="material.packageSpeci" width="120" show-overflow-tooltip resizable />
            <el-table-column label="库房分类" align="center" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdWarehouseCategory && scope.row.material.fdWarehouseCategory.warehouseCategoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="财务分类" align="center" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdFinanceCategory && scope.row.material.fdFinanceCategory.financeCategoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="产品批次号" align="left" header-align="center" width="160" show-overflow-tooltip resizable class-name="detail-col-left" header-cell-class-name="detail-col-left">
              <template slot-scope="scope">
                <span>{{ displayBatchField(scope.row, 'batchNo') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="主条码" align="center" prop="mainBarcode" width="140" show-overflow-tooltip resizable />
            <el-table-column label="辅条码" align="center" prop="subBarcode" width="140" show-overflow-tooltip resizable />
            <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable />
            <el-table-column label="储存方式" align="center" prop="material.isWay" width="100" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <dict-tag v-if="scope.row.material && scope.row.material.isWay" :options="dict.type.way_status" :value="scope.row.material.isWay" />
                <span v-else>--</span>
              </template>
            </el-table-column>
          </el-table>

          <div class="apply-pagination-wrap" ref="filterPaginationWrap">
            <pagination
              class="modal-entry-pagination"
              :total="total"
              :page.sync="queryParams.pageNum"
              :limit.sync="queryParams.pageSize"
              :page-sizes="[10, 20, 30, 50, 100]"
              layout="total, sizes, prev, pager, next, jumper"
              :hide-on-single-page="false"
              @pagination="handlePagination"
            />
          </div>
        </div>

        <div v-else class="modal-detail-section apply-modal-table-panel material-filter-table-panel" ref="filterTablePanel">
          <div class="table-wrapper">
            <el-table
              ref="singleTable"
              v-loading="loading"
              class="apply-detail-table material-filter-detail-table"
              :data="inventoryList"
              :row-class-name="inventoryIndex"
              @selection-change="handleSelectionChange"
              @row-dblclick="handleRowDblclick"
              :height="filterTableHeight"
              border
            >
              <el-table-column type="selection" width="60" align="center" class-name="apply-select-col" header-cell-class-name="apply-select-col" />
              <el-table-column label="序号" align="center" width="60" min-width="60" show-overflow-tooltip resizable class-name="apply-index-col" header-cell-class-name="apply-index-col">
                <template slot-scope="scope">
                  {{ (queryParams.pageNum - 1) * queryParams.pageSize + scope.$index + 1 }}
                </template>
              </el-table-column>
              <el-table-column label="产品编码" align="center" prop="material.code" width="130" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.code')" />
              <el-table-column label="产品名称" align="left" header-align="center" prop="material.name" width="180" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.name')" class-name="detail-col-left" header-cell-class-name="detail-col-left" />
              <el-table-column label="规格" align="left" header-align="center" prop="material.speci" width="140" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.speci')" class-name="detail-col-left" header-cell-class-name="detail-col-left" />
              <el-table-column label="型号" align="center" prop="material.model" width="120" show-overflow-tooltip resizable />
              <el-table-column label="单位" align="center" prop="material.fdUnit.unitName" width="80" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.fdUnit.unitName')" />
            <el-table-column label="库存数量" align="center" prop="qty" width="100" show-overflow-tooltip resizable sortable />
            <el-table-column label="单价" align="center" width="100" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByArchivePrice(a,b)">
              <template slot-scope="scope">
                <span>{{ archivePrice(scope.row) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产批号" align="center" prop="batchNumber" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchField(scope.row, 'batchNumber') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="有效期" align="center" prop="endTime" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchDate(scope.row, 'endTime') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产日期" align="center" prop="beginTime" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ displayBatchDate(scope.row, 'beginTime') }}</span>
              </template>
            </el-table-column>
            <el-table-column label="生产厂家" align="left" header-align="center" width="150" show-overflow-tooltip resizable sortable :sort-method="(a,b)=>sortByNested(a,b,'material.fdFactory.factoryName')" class-name="detail-col-left" header-cell-class-name="detail-col-left">
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdFactory && scope.row.material.fdFactory.factoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="供应商" align="left" header-align="center" prop="supplier.name" width="150" show-overflow-tooltip resizable class-name="detail-col-left" header-cell-class-name="detail-col-left" />
            <el-table-column label="注册证号" align="center" prop="material.registerNo" width="160" show-overflow-tooltip resizable />
            <el-table-column label="包装规格" align="center" prop="material.packageSpeci" width="120" show-overflow-tooltip resizable />
            <el-table-column label="库房分类" align="center" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdWarehouseCategory && scope.row.material.fdWarehouseCategory.warehouseCategoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="财务分类" align="center" width="120" show-overflow-tooltip resizable>
              <template slot-scope="scope">
                <span>{{ (scope.row.material && scope.row.material.fdFinanceCategory && scope.row.material.fdFinanceCategory.financeCategoryName) || '--' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="产品批次号" align="left" header-align="center" width="160" show-overflow-tooltip resizable class-name="detail-col-left" header-cell-class-name="detail-col-left">
              <template slot-scope="scope">
                <span>{{ displayBatchField(scope.row, 'batchNo') }}</span>
              </template>
            </el-table-column>
              <el-table-column label="主条码" align="center" prop="mainBarcode" width="140" show-overflow-tooltip resizable />
              <el-table-column label="辅条码" align="center" prop="subBarcode" width="140" show-overflow-tooltip resizable />
              <el-table-column label="仓库" align="center" prop="warehouse.name" width="120" show-overflow-tooltip resizable />
              <el-table-column label="储存方式" align="center" prop="material.isWay" width="100" show-overflow-tooltip resizable>
                <template slot-scope="scope">
                  <dict-tag v-if="scope.row.material && scope.row.material.isWay" :options="dict.type.way_status" :value="scope.row.material.isWay" />
                  <span v-else>--</span>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <div class="apply-pagination-wrap" ref="filterPaginationWrap">
            <pagination
              class="modal-entry-pagination"
              :total="total"
              :page.sync="queryParams.pageNum"
              :limit.sync="queryParams.pageSize"
              :page-sizes="[10, 20, 30, 50, 100]"
              layout="total, sizes, prev, pager, next, jumper"
              :hide-on-single-page="false"
              @pagination="handlePagination"
            />
          </div>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script>
import { listInventory } from '@/api/warehouse/inventory'
import { sortInventoryRowsByNameSpecCodeMaterialId } from '@/utils/stocktakingInventorySort'
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse'
/** 下拉用 listDeptSafe，避免依赖 foundation:supplier:list（科室审核/库存选择等场景） */
import SelectSupplier from '@/components/SelectModel/SelectSupplierDept'

export default {
  name: 'SelectInventory',
  dicts: ['way_status'],
  components: { SelectWarehouse, SelectSupplier },
  props: {
    DialogComponentShow: [Boolean],
    warehouseValue: [String, Number],
    supplierValue: [String, Number],
    selectedDetails: Array,
    excludeZeroQty: {
      type: Boolean,
      default: false
    },
    hideSupplierQuery: {
      type: Boolean,
      default: false
    },
    lockedMaterialId: {
      type: [String, Number],
      default: null
    },
    ignoreSelectedDetailRowIndex: {
      type: Number,
      default: null
    },
    modalTitle: {
      type: String,
      default: '库存明细'
    },
    stocktakingPickSortByMaterial: {
      type: Boolean,
      default: false
    },
    /** 嵌套在父业务弹窗内（退货申请 TH-添加明细 等，对齐到货验收 RK-添加明细） */
    nested: {
      type: Boolean,
      default: false
    },
    /** CK-添加明细：同一耗材多批次合并为一行汇总，单价取耗材档案价格 */
    aggregateByMaterial: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      show: false,
      loading: false,
      selectRow: [],
      isShow: true,
      showSearch: true,
      total: 0,
      inventoryList: [],
      groupedAllList: [],
      filterTableHeight: 400,
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        warehouseId: null,
        materialId: null,
        materialName: null,
        materialSpeci: null,
        materialModel: null,
        supplierId: null,
        batchNo: null,
        onlyPositiveQty: true
      },
      selectedRowMap: {},
      detailSelectedRowMap: {}
    }
  },
  computed: {
    isMaterialLocked() {
      const lock = this.lockedMaterialId
      return lock != null && String(lock).trim() !== ''
    },
    /** 添加明细按产品汇总；「选批次」锁定耗材时仍按批次列出 */
    shouldAggregate() {
      return !!(this.aggregateByMaterial && !this.isMaterialLocked)
    },
    selectedDetailsForOccupiedFilter() {
      const list = this.selectedDetails
      if (!Array.isArray(list) || !list.length) {
        return []
      }
      const idx = this.ignoreSelectedDetailRowIndex
      if (idx == null || idx < 0 || idx >= list.length) {
        return list
      }
      return list.filter((_, i) => i !== idx)
    }
  },
  mounted() {
    this.show = this.DialogComponentShow || false
    this.queryParams.warehouseId = this.warehouseValue
    this.applyHeaderSupplierFilter()
    this.applyLockedMaterialToQuery()
    if (this.show) {
      this.getList()
    }
    window.addEventListener('resize', this.onFilterWindowResize)
    this.$nextTick(() => this.updateFilterTableHeight())
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onFilterWindowResize)
  },
  watch: {
    DialogComponentShow(newVal) {
      this.show = newVal
      if (newVal) {
        this.selectedRowMap = {}
        this.detailSelectedRowMap = {}
        this.selectRow = []
        this.queryParams.pageNum = 1
        this.queryParams.warehouseId = this.warehouseValue
        this.applyHeaderSupplierFilter()
        this.applyLockedMaterialToQuery()
        this.getList()
        this.$nextTick(() => {
          this.updateFilterTableHeight()
          if (this.inventoryList && this.inventoryList.length > 0) {
            this.markSelectedItems()
          }
        })
      }
    },
    selectedDetails: {
      handler() {
        if (this.show && this.inventoryList && this.inventoryList.length > 0) {
          this.$nextTick(() => {
            this.markSelectedItems()
          })
        }
      },
      deep: true
    },
    ignoreSelectedDetailRowIndex() {
      if (this.show) {
        this.getList()
      }
    }
  },
  methods: {
    applyLockedMaterialToQuery() {
      const lock = this.lockedMaterialId
      if (lock != null && String(lock).trim() !== '') {
        this.queryParams.materialId = lock
        this.queryParams.materialName = null
        this.queryParams.materialSpeci = null
        this.queryParams.materialModel = null
      } else {
        this.queryParams.materialId = null
      }
    },
    getRowKey(row) {
      if (!row) return null
      if (row._isMaterialAgg) {
        return `agg__${row.materialId != null ? row.materialId : ''}__${row.warehouseId != null ? row.warehouseId : ''}`
      }
      if (row.id != null) return String(row.id)
      if (row.materialId != null && row.batchNo) return `${row.materialId}__${row.batchNo}`
      return null
    },
    isAggRow(row) {
      return !!(row && row._isMaterialAgg)
    },
    archivePrice(row) {
      const p = row && row.material && row.material.price
      if (p != null && p !== '') return p
      return row && row.unitPrice != null ? row.unitPrice : ''
    },
    sortByArchivePrice(a, b) {
      const na = Number(this.archivePrice(a))
      const nb = Number(this.archivePrice(b))
      const va = Number.isNaN(na) ? 0 : na
      const vb = Number.isNaN(nb) ? 0 : nb
      return va - vb
    },
    displayBatchField(row, field) {
      if (this.isAggRow(row)) return ''
      const v = row && row[field]
      return v != null && String(v).trim() !== '' ? v : '--'
    },
    displayBatchDate(row, field) {
      if (this.isAggRow(row)) return ''
      const v = row && row[field]
      if (v == null || v === '') return '--'
      return this.parseTime(v, '{y}-{m}-{d}')
    },
    groupInventoryByMaterial(rows) {
      const map = new Map()
      ;(rows || []).forEach((row) => {
        if (!row) return
        const mid = row.materialId != null ? String(row.materialId) : ''
        const wid = row.warehouseId != null ? String(row.warehouseId) : ''
        const key = `${mid}__${wid}`
        if (!map.has(key)) map.set(key, [])
        map.get(key).push(row)
      })
      const out = []
      map.forEach((list) => {
        if (!list.length) return
        if (list.length === 1) {
          const one = Object.assign({}, list[0])
          one._isMaterialAgg = false
          one._sourceRows = [list[0]]
          one.unitPrice = this.archivePrice(one)
          out.push(one)
          return
        }
        const first = list[0]
        let qty = 0
        list.forEach((r) => {
          qty += Number(r.qty) || 0
        })
        const summary = Object.assign({}, first)
        summary.qty = qty
        summary.amt = null
        summary.unitPrice = this.archivePrice(first)
        summary.batchNo = null
        summary.batchNumber = null
        summary.beginTime = null
        summary.endTime = null
        summary.mainBarcode = null
        summary.subBarcode = null
        summary._isMaterialAgg = true
        summary._sourceRows = list
        out.push(summary)
      })
      return out
    },
    applyGroupPage() {
      const n = this.queryParams.pageNum || 1
      const s = this.queryParams.pageSize || 10
      const all = this.groupedAllList || []
      const maxPage = Math.max(1, Math.ceil(all.length / s) || 1)
      if (n > maxPage) {
        this.queryParams.pageNum = maxPage
      }
      const page = this.queryParams.pageNum || 1
      const start = (page - 1) * s
      this.inventoryList = all.slice(start, start + s)
    },
    expandSelectedRows(rows) {
      const emitRows = []
      ;(rows || []).forEach((row) => {
        if (!row) return
        const sources = row._sourceRows && row._sourceRows.length ? row._sourceRows : [row]
        sources.forEach((src) => {
          if (!src) return
          const copy = Object.assign({}, src)
          copy.unitPrice = this.archivePrice(src.material ? src : row)
          emitRows.push(copy)
        })
      })
      return emitRows
    },
    applyHeaderSupplierFilter() {
      if (this.hideSupplierQuery) {
        this.queryParams.supplierId = this.supplierValue
        this.queryParams.warehouseId = this.warehouseValue
      }
    },
    handlePagination({ page, limit }) {
      if (page != null) this.queryParams.pageNum = page
      if (limit != null) this.queryParams.pageSize = limit
      if (this.shouldAggregate && this.groupedAllList && this.groupedAllList.length) {
        this.applyGroupPage()
        this.$nextTick(() => {
          this.markSelectedItems()
          this.updateFilterTableHeight()
        })
        return
      }
      this.getList()
    },
    getList() {
      this.applyHeaderSupplierFilter()
      if (this.warehouseValue != null && this.warehouseValue !== '') {
        this.queryParams.warehouseId = this.warehouseValue
      }
      this.applyLockedMaterialToQuery()
      this.queryParams.onlyPositiveQty = true
      this.loading = true
      const query = { ...this.queryParams }
      if (this.excludeZeroQty) {
        query.excludeZeroQty = true
      }
      if (this.shouldAggregate) {
        query.pageNum = 1
        query.pageSize = 5000
      }
      listInventory(query)
        .then(response => {
          let rows = response.rows || []
          if (this.isMaterialLocked) {
            const lid = String(this.lockedMaterialId).trim()
            rows = rows.filter((it) => it && String(it.materialId) === lid)
          }
          const occ = this.selectedDetailsForOccupiedFilter
          let list
          let filteredCount = 0
          if (occ && occ.length) {
            const existedKeySet = new Set(
              occ
                .filter(d => d && d.materialId != null && d.batchNo)
                .map(d => `${d.materialId}__${d.batchNo}`)
            )
            const existedInvIds = new Set(
              occ
                .map((d) => (d && d.kcNo != null && d.kcNo !== '' ? String(d.kcNo) : ''))
                .filter((s) => s)
            )
            list = rows.filter((it) => {
              if (!it) {
                return true
              }
              if (it.id != null && existedInvIds.has(String(it.id))) {
                filteredCount++
                return false
              }
              const key = it.materialId != null && it.batchNo ? `${it.materialId}__${it.batchNo}` : null
              if (key && existedKeySet.has(key)) {
                filteredCount++
                return false
              }
              return true
            })
          } else {
            list = rows
          }
          if (this.stocktakingPickSortByMaterial && list && list.length) {
            list = sortInventoryRowsByNameSpecCodeMaterialId(list)
          }
          if (this.shouldAggregate) {
            this.groupedAllList = this.groupInventoryByMaterial(list)
            this.total = this.groupedAllList.length
            this.applyGroupPage()
          } else {
            this.groupedAllList = []
            this.inventoryList = list
            const serverTotal = response.total != null ? Number(response.total) : 0
            // 本页因「已选占用」被滤掉时，分页总数按可见行修正，避免「共 N 条」但表空
            this.total = filteredCount > 0 ? Math.max(0, serverTotal - filteredCount) : serverTotal
          }
          this.loading = false
          this.$nextTick(() => {
            this.markSelectedItems()
            this.updateFilterTableHeight()
          })
        })
        .catch(() => {
          this.loading = false
        })
    },
    markSelectedItems() {
      if (!this.inventoryList || !this.inventoryList.length || !this.$refs.singleTable) {
        return
      }
      this.$refs.singleTable.clearSelection()
      const selectedRows = []
      this.inventoryList.forEach(inventoryItem => {
        const key = this.getRowKey(inventoryItem)
        if (key && this.selectedRowMap[key]) {
          selectedRows.push(inventoryItem)
        }
      })
      const ign = this.ignoreSelectedDetailRowIndex
      const details = Array.isArray(this.selectedDetails) ? this.selectedDetails : []
      this.inventoryList.forEach(inventoryItem => {
        const isSelected = details.some((detail, idx) => {
          if (ign != null && idx === ign) {
            return false
          }
          return detail.materialId === inventoryItem.materialId && detail.batchNo === inventoryItem.batchNo
        })
        if (isSelected) {
          selectedRows.push(inventoryItem)
        }
      })
      if (selectedRows.length > 0 && this.$refs.singleTable) {
        selectedRows.forEach(row => {
          this.$refs.singleTable.toggleRowSelection(row, true)
        })
      }
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.applyHeaderSupplierFilter()
      this.queryParams.warehouseId = this.warehouseValue
      this.queryParams.onlyPositiveQty = true
      this.applyLockedMaterialToQuery()
      this.handleQuery()
    },
    handleSelectionChange(val) {
      const pageKeys = (this.inventoryList || [])
        .map(row => this.getRowKey(row))
        .filter(Boolean)
      pageKeys.forEach(key => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key)
        }
      })
      Object.keys(this.detailSelectedRowMap || {}).forEach(k => {
        this.$delete(this.detailSelectedRowMap, k)
      })
      ;(val || []).forEach(row => {
        const key = this.getRowKey(row)
        if (key) {
          this.$set(this.selectedRowMap, key, row)
        }
        const idx = this.inventoryList.indexOf(row)
        if (idx >= 0) {
          this.$set(this.detailSelectedRowMap, idx, true)
        }
      })
      this.selectRow = Object.values(this.selectedRowMap)
    },
    /** 双击行切换勾选（再次双击取消） */
    handleRowDblclick(row, column) {
      if (!row) return
      if (column && column.type === 'selection') return
      const table = this.$refs.singleTable
      if (!table) return
      const key = this.getRowKey(row)
      const selected = !!(key && this.selectedRowMap && this.selectedRowMap[key])
      table.toggleRowSelection(row, !selected)
    },
    handleClose() {
      this.show = false
      this.selectedRowMap = {}
      this.detailSelectedRowMap = {}
      this.selectRow = []
      this.$emit('closeDialog')
    },
    checkBtn() {
      if (!this.selectRow || this.selectRow.length === 0) {
        this.$message({ message: '请先选择数据', type: 'warning' })
        return
      }
      this.$emit('selectData', this.selectRow)
      this.handleClose()
    },
    inventoryIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected'
      }
      return ''
    },
    sortByNested(a, b, path) {
      const getVal = (obj) => {
        if (!obj) return ''
        const keys = path.split('.')
        let v = obj
        for (let i = 0; i < keys.length; i++) {
          v = v ? v[keys[i]] : ''
        }
        return v == null ? '' : String(v)
      }
      return getVal(a).localeCompare(getVal(b), 'zh-CN')
    },
    onFilterWindowResize() {
      this.updateFilterTableHeight()
    },
    updateFilterTableHeight() {
      if (!this.show) return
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

/* 页面级：限制在 app-container 内，不盖左侧菜单 */
.inventory-select-full-modal.local-modal-mask {
  position: absolute !important;
  left: 0 !important;
  top: 0 !important;
  right: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  max-width: none;
  background: rgba(0, 0, 0, 0.35);
  z-index: 2000;
  overflow: hidden;
}

.local-modal-content {
  background: #fff;
  width: 100%;
  height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  box-sizing: border-box;
}

.inventory-select-full-modal .local-modal-content {
  height: 100%;
  max-height: 100%;
  min-height: 0;
  border-radius: 6px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.18);
  padding-bottom: 0;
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

.close-btn:hover,
.close-btn:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

.inventory-lock-hint {
  display: inline-block;
  color: #909399;
  font-size: 12px;
  line-height: 1.5;
  padding: 4px 0 8px;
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
.inventory-select-mask.material-filter-mask--nested {
  position: absolute;
  z-index: 3100;
}

.inventory-select-mask.material-filter-mask--nested .local-modal-content.material-filter-modal--nested {
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
}

.inventory-select-mask .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}

.inventory-select-form.modal-form-compact {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* 页面级：标题下紧接查询区，留白对齐 RK */
.inventory-select-full-modal > .local-modal-content > .inventory-select-form.modal-form-compact {
  padding: 8px 0 12px !important;
}

.inventory-select-mask.material-filter-mask--nested .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.inventory-select-mask .local-modal-content .apply-modal-query-panel {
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

.inventory-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row {
  gap: 6px;
  margin-bottom: 4px;
}

.inventory-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row:last-child {
  margin-bottom: 0;
}

.inventory-select-mask .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
}

.inventory-select-mask .local-modal-content .apply-modal-toolbar.list-toolbar {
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

.inventory-select-mask .local-modal-content .apply-modal-toolbar.list-toolbar .list-toolbar-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

/* 重置/取消：与搜索/确定同高，浅底背景 + 图标 */
.inventory-select-mask .local-modal-content .apply-modal-toolbar .spd-btn.el-button {
  height: 32px !important;
  min-height: 32px !important;
  padding: 0 14px !important;
  font-size: 13px !important;
  line-height: 30px !important;
  border-radius: 6px !important;
  vertical-align: middle;
}

.inventory-select-mask .local-modal-content .apply-modal-toolbar .spd-btn.el-button [class*="el-icon-"] {
  font-size: 13px !important;
  margin-right: 4px;
  vertical-align: middle;
}

.inventory-select-mask .local-modal-content .apply-modal-toolbar .spd-btn--secondary.el-button {
  background: #f1f5f9 !important;
  border: 1px solid #cbd5e1 !important;
  color: #334155 !important;
}

.inventory-select-mask .local-modal-content .apply-modal-toolbar .spd-btn--secondary.el-button:hover,
.inventory-select-mask .local-modal-content .apply-modal-toolbar .spd-btn--secondary.el-button:focus {
  background: #e2e8f0 !important;
  border-color: #94a3b8 !important;
  color: #0f172a !important;
}

.inventory-select-mask .apply-modal-detail-title {
  margin-right: 12px;
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  line-height: 28px;
}

.inventory-select-mask .local-modal-content .apply-modal-table-panel.material-filter-table-panel {
  flex: 1 1 0%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

.inventory-select-mask .local-modal-content .apply-modal-table-panel > .table-wrapper {
  overflow: hidden;
  border-bottom: none;
  flex: 1 1 0%;
  min-height: 0;
  position: relative;
}

.inventory-select-mask .local-modal-content .apply-modal-table-panel > .apply-pagination-wrap {
  flex: 0 0 auto;
  overflow: visible !important;
  padding: 4px 8px;
  box-sizing: border-box;
  background: #fff;
  border-top: 1px solid #EBEEF5;
  position: relative;
  z-index: 6;
}

/* 滚动条跟在表体底部，不要悬空 */
.inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table > .el-table__body-wrapper {
  overflow: auto !important;
}
.inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar {
  height: 12px !important;
  width: 8px !important;
}
.inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table > .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}

.inventory-select-mask.material-filter-mask--nested .material-filter-form.modal-form-compact > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.inventory-select-mask.material-filter-mask--nested .apply-table-panel > .apply-main-table {
  margin-top: 0;
  flex: 0 0 auto;
  border-radius: 10px 10px 0 0;
  box-shadow: none;
  margin-bottom: 0;
}

.inventory-select-mask.material-filter-mask--nested .apply-table-panel .apply-pagination-wrap {
  flex: 0 0 auto;
  border-top: 1px solid #EBEEF5;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 4px 8px;
  box-sizing: border-box;
}

.inventory-select-mask.material-filter-mask--nested .apply-table-panel .apply-pagination-wrap .pagination-container {
  padding: 0 !important;
  margin: 0 !important;
  background: transparent;
}

.inventory-select-mask.material-filter-mask--nested .apply-table-panel > .apply-main-table > .el-table__body-wrapper {
  overflow: auto !important;
}

/* 表头/明细行高一致：42px（对齐 RK / 到货验收） */
.inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th,
.inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th.el-table__cell,
.inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th.is-leaf {
  height: 42px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  vertical-align: middle !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  box-sizing: border-box !important;
}

.inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
}

html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table tbody td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  min-height: 42px !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}

html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table tbody td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  min-height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  box-sizing: border-box !important;
}

/* 嵌套表（apply-main-table）同样禁止换行 */
html body .inventory-select-mask .apply-main-table.el-table th .cell,
html body .inventory-select-mask .apply-main-table.el-table td .cell,
html body .inventory-select-mask .material-filter-detail-table.el-table th .cell,
html body .inventory-select-mask .material-filter-detail-table.el-table td .cell {
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
}

/* 产品名称/规格/产品批次号/供应商/生产厂家：表头居中、明细左对齐（选择器需压过通用居中） */
html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table tbody td.detail-col-left.el-table__cell > .cell,
html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table tbody td.detail-col-left.el-table__cell,
html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table .el-table__fixed-body-wrapper tbody td.detail-col-left.el-table__cell > .cell,
html body .inventory-select-mask .apply-main-table.el-table tbody td.detail-col-left.el-table__cell > .cell,
html body .inventory-select-mask .apply-main-table.el-table tbody td.detail-col-left.el-table__cell,
html body .inventory-select-mask .apply-main-table.el-table .el-table__fixed-body-wrapper tbody td.detail-col-left.el-table__cell > .cell {
  text-align: left !important;
  justify-content: flex-start !important;
}

html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th.detail-col-left.el-table__cell > .cell,
html body .inventory-select-mask .local-modal-content .apply-modal-table-panel .material-filter-detail-table.el-table.apply-detail-table thead th.detail-col-left .cell,
html body .inventory-select-mask .apply-main-table.el-table thead th.detail-col-left.el-table__cell > .cell,
html body .inventory-select-mask .apply-main-table.el-table thead th.detail-col-left .cell {
  text-align: center !important;
  justify-content: center !important;
}

/* 勾选列 + 序号列：CSS sticky 固定左侧（避免 Element fixed 双表悬停延迟/高亮不同步） */
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table td.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.el-table-column--selection,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table td.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table th.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table td.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table th.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table td.el-table-column--selection {
  position: sticky !important;
  left: 0 !important;
  z-index: 3;
  width: 60px !important;
  min-width: 60px !important;
  max-width: 60px !important;
  box-sizing: border-box !important;
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.apply-index-col,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table td.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table th.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table td.apply-index-col {
  position: sticky !important;
  left: 60px !important;
  z-index: 3;
  width: 60px !important;
  min-width: 60px !important;
  max-width: 60px !important;
  box-sizing: border-box !important;
  background-color: #fff !important;
  border-right: 1px solid #e2e8f0;
}

html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.el-table-column--selection,
html body .inventory-select-mask .material-filter-detail-table.el-table.apply-detail-table th.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table th.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table th.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table th.apply-index-col {
  z-index: 4;
  background-color: #f1f5f9 !important;
}

/* 关闭按钮悬停：红色背景（对齐 RK） */
html body .inventory-select-mask .modal-header .close-btn:hover,
html body .inventory-select-mask .modal-header .close-btn:focus {
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}

/* 取消全局 0.3s 过渡，悬停即时变色；整行含 sticky 勾选/序号 */
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr > td,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr > td .cell,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr > td,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr > td .cell {
  transition: none !important;
}

html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr:hover > td,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr:hover > td .cell,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr:hover > td.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr:hover > td.el-table-column--selection,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr:hover > td.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr:hover > td,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr:hover > td .cell,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr:hover > td.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr:hover > td.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr:hover > td.apply-index-col {
  background-color: #D6EBFF !important;
}

html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected > td,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected > td .cell,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected > td.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected > td.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected > td,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected > td .cell,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected > td.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected > td.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected > td.apply-index-col {
  background-color: #B8DAFF !important;
}

html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected:hover > td,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected:hover > td .cell,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
html body .inventory-select-mask .material-filter-detail-table.el-table .el-table__body tr.apply-row-selected:hover > td.apply-index-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected:hover > td,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected:hover > td .cell,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected:hover > td.apply-select-col,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected:hover > td.el-table-column--selection,
html body .inventory-select-mask .apply-main-table.el-table .el-table__body tr.apply-row-selected:hover > td.apply-index-col {
  background-color: #A0CBFF !important;
}
</style>
