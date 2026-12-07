<template>
  <transition name="modal-fade">
    <div v-if="detailDialogVisible" class="local-modal-mask">
      <transition name="modal-zoom">
        <div v-if="detailDialogVisible" class="local-modal-content">
          <div class="modal-header">
            <div class="modal-title">查看发票详情</div>
            <el-button size="small" class="close-btn" @click="closeDetailView">关闭</el-button>
          </div>
          <div class="modal-body invoice-detail-body">
            <el-form
              ref="detailForm"
              :model="detailForm"
              label-width="70px"
              size="small"
              class="invoice-detail-header-form"
            >
              <div class="form-fields-container list-query-panel invoice-detail-query-panel">
                <el-row :gutter="0" type="flex" class="invoice-detail-form-row">
                  <el-col class="invoice-detail-field">
                    <el-form-item label="单号">
                      <el-input v-model="detailForm.billNo" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field invoice-detail-field--wide">
                    <el-form-item label="供应商">
                      <el-input v-model="detailForm.supplierName" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="仓库">
                      <el-input v-model="detailForm.warehouseName" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="总金额">
                      <el-input v-model="detailForm.totalAmount" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="制单人">
                      <el-input v-model="detailForm.createrName" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="制单日期">
                      <el-input v-model="detailForm.billDate" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="发票号">
                      <el-input v-model="detailForm.invoiceNumber" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="发票金额">
                      <el-input v-model="detailForm.invoiceAmount" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                  <el-col class="invoice-detail-field">
                    <el-form-item label="发票日期">
                      <el-input v-model="detailForm.invoiceTime" readonly class="apply-query-input apply-query-field invoice-detail-readonly" />
                    </el-form-item>
                  </el-col>
                </el-row>
              </div>
            </el-form>

            <div class="detail-table-container invoice-detail-table-wrap">
              <el-table
                ref="detailEntryTable"
                :data="detailForm.stkIoBillEntryList"
                border
                stripe
                class="apply-detail-table invoice-detail-table"
                height="100%"
                :row-class-name="detailEntryRowClassName"
                @selection-change="handleDetailEntrySelectionChange"
                @row-dblclick="handleDetailEntryDblclick"
              >
                <el-table-column type="selection" width="48" align="center" class-name="apply-select-col" />
                <el-table-column type="index" label="序号" align="center" width="50" class-name="apply-index-col" />
                <el-table-column label="产品编码" align="center" width="110" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.materialCode || (scope.row.material && scope.row.material.code) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column
                  label="产品名称"
                  align="left"
                  header-align="center"
                  min-width="180"
                  show-overflow-tooltip
                  sortable
                  :sort-method="(a, b) => sortDetailField(a, b, 'materialName', 'material.name')"
                >
                  <template slot-scope="scope">
                    <span>{{ scope.row.materialName || (scope.row.material && scope.row.material.name) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column
                  label="规格"
                  align="left"
                  header-align="center"
                  min-width="130"
                  show-overflow-tooltip
                  sortable
                  :sort-method="(a, b) => sortDetailField(a, b, 'materialSpeci', 'material.speci')"
                >
                  <template slot-scope="scope">
                    <span>{{ scope.row.materialSpeci || (scope.row.material && scope.row.material.speci) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column
                  label="型号"
                  align="left"
                  header-align="center"
                  width="100"
                  show-overflow-tooltip
                  sortable
                  :sort-method="(a, b) => sortDetailField(a, b, 'materialModel', 'material.model')"
                >
                  <template slot-scope="scope">
                    <span>{{ scope.row.materialModel || (scope.row.material && scope.row.material.model) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="单位" align="center" width="56" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.unitName || (scope.row.material && scope.row.material.fdUnit && scope.row.material.fdUnit.unitName) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="数量" align="center" prop="qty" width="70" show-overflow-tooltip />
                <el-table-column label="单价" align="center" prop="unitPrice" width="90" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span v-if="scope.row.unitPrice">{{ scope.row.unitPrice | formatPrice }}</span>
                    <span v-else>--</span>
                  </template>
                </el-table-column>
                <el-table-column label="金额" align="center" prop="amt" width="90" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span v-if="scope.row.amt">{{ scope.row.amt | formatCurrency }}</span>
                    <span v-else>--</span>
                  </template>
                </el-table-column>
                <el-table-column label="批号" align="center" prop="batchNumber" min-width="120" show-overflow-tooltip />
                <el-table-column label="有效期" align="center" prop="endTime" width="100" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span v-if="scope.row.endTime">{{ parseTime(scope.row.endTime, '{y}-{m}-{d}') }}</span>
                    <span v-else>--</span>
                  </template>
                </el-table-column>
                <el-table-column label="生产日期" align="center" prop="beginTime" width="100" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span v-if="scope.row.beginTime">{{ parseTime(scope.row.beginTime, '{y}-{m}-{d}') }}</span>
                    <span v-else>--</span>
                  </template>
                </el-table-column>
                <el-table-column label="生产厂家" align="left" header-align="center" min-width="160" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.factoryName || (scope.row.material && scope.row.material.fdFactory && scope.row.material.fdFactory.factoryName) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="供应商" align="left" header-align="center" min-width="160" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.supplierName || (scope.row.supplier && scope.row.supplier.name) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="注册证号" align="center" min-width="140" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.registerNo || (scope.row.material && scope.row.material.registerNo) || '--' }}</span>
                  </template>
                </el-table-column>
                <el-table-column label="库房分类" align="center" width="100" show-overflow-tooltip>
                  <template slot-scope="scope">
                    <span>{{ scope.row.warehouseCategoryName || (scope.row.material && scope.row.material.fdWarehouseCategory && scope.row.material.fdWarehouseCategory.warehouseCategoryName) || '--' }}</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </div>
      </transition>
    </div>
  </transition>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'InvoiceEntryDetailDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'InvoiceEntry')],
  inheritAttrs: false,
  data() {
    return {
      detailSelectedRows: [],
      detailSelectedRowMap: {}
    }
  },
  watch: {
    detailDialogVisible(val) {
      if (!val) {
        this.detailSelectedRows = []
        this.detailSelectedRowMap = {}
      }
    }
  },
  methods: {
    detailEntryRowClassName({ row, rowIndex }) {
      if (this.detailSelectedRowMap && this.detailSelectedRowMap[rowIndex]) {
        return 'apply-row-selected'
      }
      return ''
    },
    handleDetailEntrySelectionChange(selection) {
      this.detailSelectedRows = selection || []
      const map = {}
      const list = (this.detailForm && this.detailForm.stkIoBillEntryList) || []
      ;(selection || []).forEach((row) => {
        const idx = list.indexOf(row)
        if (idx >= 0) map[idx] = true
      })
      this.detailSelectedRowMap = map
    },
    handleDetailEntryDblclick(row, column) {
      if (!row) return
      if (column && column.type === 'selection') return
      const table = this.$refs.detailEntryTable
      if (!table) return
      const list = (this.detailForm && this.detailForm.stkIoBillEntryList) || []
      const idx = list.indexOf(row)
      const selected = idx >= 0 && !!(this.detailSelectedRowMap && this.detailSelectedRowMap[idx])
      table.toggleRowSelection(row, !selected)
    },
    sortDetailField(a, b, flatKey, nestedPath) {
      const getVal = (obj) => {
        if (!obj) return ''
        if (obj[flatKey] != null && obj[flatKey] !== '') return String(obj[flatKey])
        if (!nestedPath) return ''
        const keys = nestedPath.split('.')
        let v = obj
        for (const k of keys) {
          v = v && v[k]
        }
        return v != null ? String(v) : ''
      }
      const va = getVal(a)
      const vb = getVal(b)
      if (va < vb) return -1
      if (va > vb) return 1
      return 0
    }
  }
}
</script>

<style lang="scss">
/* 顶部表头：紧凑排布，控件宽高对齐搜索区 */
html body .app-container.invoice-entry-page .invoice-detail-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 8px 10px 10px;
  box-sizing: border-box;
  overflow: hidden;
}

html body .app-container.invoice-entry-page .invoice-detail-header-form {
  flex-shrink: 0;
  margin-bottom: 8px;
}

html body .app-container.invoice-entry-page .invoice-detail-query-panel {
  padding: 8px 10px !important;
}

html body .app-container.invoice-entry-page .invoice-detail-form-row {
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

html body .app-container.invoice-entry-page .invoice-detail-field {
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
}

html body .app-container.invoice-entry-page .invoice-detail-field .el-form-item {
  margin-bottom: 0 !important;
  margin-right: 0 !important;
}

html body .app-container.invoice-entry-page .invoice-detail-field .apply-query-field,
html body .app-container.invoice-entry-page .invoice-detail-field .apply-query-input {
  width: 150px !important;
}

html body .app-container.invoice-entry-page .invoice-detail-field--wide .apply-query-field,
html body .app-container.invoice-entry-page .invoice-detail-field--wide .apply-query-input {
  width: 200px !important;
}

html body .app-container.invoice-entry-page .invoice-detail-field .el-input__inner,
html body .app-container.invoice-entry-page .invoice-detail-field .invoice-detail-readonly .el-input__inner {
  height: 32px !important;
  min-height: 32px !important;
  line-height: 32px !important;
  background-color: #fff !important;
  color: #606266 !important;
  cursor: default;
}

html body .app-container.invoice-entry-page .invoice-detail-table-wrap {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* 行高对齐库存查询 42px；悬停/选中变色 */
html body .app-container.invoice-entry-page .invoice-detail-table.el-table td.el-table__cell,
html body .app-container.invoice-entry-page .invoice-detail-table.el-table th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
}

html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body td.el-table__cell > .cell,
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__header th.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
}

html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr:hover > td,
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr:hover > td .cell {
  background-color: #d6ebff !important;
}

html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr.apply-row-selected > td,
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr.apply-row-selected > td .cell {
  background-color: #b8daff !important;
}

html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr.apply-row-selected:hover > td,
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body tr.apply-row-selected:hover > td .cell {
  background-color: #a0cbff !important;
}

/* 底部横向滚动条加粗（对齐库存查询） */
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar:vertical {
  width: 8px !important;
}
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar:horizontal {
  height: 12px !important;
}
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #909090 !important;
  border-radius: 4px !important;
}
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #707070 !important;
}
html body .app-container.invoice-entry-page .invoice-detail-table .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #e8e8e8 !important;
  border-radius: 4px !important;
}
</style>
