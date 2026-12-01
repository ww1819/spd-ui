<template>
  <div class="gz-dep-table-panel">
    <div class="table-container" ref="tablePanel">
      <el-table
        ref="table"
        class="gz-dep-main-table"
        v-loading="loading"
        :data="summaryList"
        :height="tableHeight"
        :row-key="getSummaryRowKey"
        :row-class-name="gzDepRowClassName"
        border
        stripe
        @selection-change="handleSelectionChange"
        @row-dblclick="handleSummaryRowDblclick"
      >
        <el-table-column type="selection" width="48" align="center" header-align="center" class-name="col-serial-center" />
        <el-table-column type="index" label="序号" width="80" align="center" header-align="center" class-name="col-serial-center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span class="col-serial-center-text">{{ scope.$index + 1 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="产品编码" align="left" header-align="center" class-name="ctk-col-left" prop="materialCode" width="145" min-width="130" show-overflow-tooltip resizable sortable :sort-method="sortByMaterialCode"/>
        <el-table-column label="产品名称" align="left" header-align="center" class-name="ctk-col-left" prop="materialName" width="185" min-width="170" show-overflow-tooltip resizable sortable :sort-method="sortByMaterialName"/>
        <el-table-column
          v-for="col in hisChargeItemColumnDefs"
          :key="'his-charge-' + col.key"
          :label="col.label"
          :width="col.width"
          align="left"
          header-align="center"
          class-name="ctk-col-left"
          show-overflow-tooltip
          resizable
        >
          <template slot-scope="scope">
            <span>{{ col.text(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="规格" align="left" header-align="center" class-name="ctk-col-left" prop="materialSpeci" width="120" min-width="100" show-overflow-tooltip resizable sortable :sort-method="sortBySpeci"/>
        <el-table-column label="型号" align="left" header-align="center" class-name="ctk-col-left" prop="materialModel" width="120" min-width="90" show-overflow-tooltip resizable sortable :sort-method="sortByModel"/>
        <el-table-column label="单位" align="left" header-align="center" class-name="ctk-col-left" width="100" min-width="90" show-overflow-tooltip resizable sortable :sort-method="sortByUnitName">
          <template slot-scope="scope">
            <span>{{ scope.row.unitName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="单价" align="center" prop="unitPrice" width="120" show-overflow-tooltip resizable sortable :sort-method="sortByUnitPrice">
          <template slot-scope="scope">
            <span v-if="scope.row.unitPrice">{{ scope.row.unitPrice | formatPrice }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="数量" align="center" prop="totalQty" width="100" show-overflow-tooltip resizable sortable :sort-method="sortByTotalQty"/>
        <el-table-column label="金额" align="center" prop="totalAmt" width="120" show-overflow-tooltip resizable sortable :sort-method="sortByTotalAmt">
          <template slot-scope="scope">
            <span v-if="scope.row.totalAmt">{{ scope.row.totalAmt | formatCurrency}}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="科室" align="left" header-align="center" class-name="ctk-col-left" prop="departmentName" width="120" show-overflow-tooltip resizable/>
        <el-table-column label="生产厂家" align="left" header-align="center" class-name="ctk-col-left" prop="factoryName" width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.factoryName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="供应商" align="left" header-align="center" class-name="ctk-col-left" prop="supplierName" width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.supplierName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="注册证号" align="left" header-align="center" class-name="ctk-col-left" prop="registerNo" width="180" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.registerNo || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="注册证有效期" align="left" header-align="center" class-name="ctk-col-left" width="140" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span v-if="scope.row.periodDate">{{ parseTime(scope.row.periodDate, '{y}-{m}-{d}') }}</span>
            <span v-else>--</span>
          </template>
        </el-table-column>
        <el-table-column label="包装规格" align="left" header-align="center" class-name="ctk-col-left" prop="packageSpeci" width="120" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.packageSpeci || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="财务分类" align="left" header-align="center" class-name="ctk-col-left" prop="financeCategoryName" width="120" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.financeCategoryName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="库房分类" align="left" header-align="center" class-name="ctk-col-left" prop="warehouseCategoryName" width="120" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.warehouseCategoryName || '--' }}</span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <div class="pagination-summary" v-if="total > 0">
        <span class="summary-label">合计：</span>总数量: {{ calculateTotalQty }}，总金额: {{ calculateTotalAmt }}，当前页数量: {{ pageTotalQty }}，当前页金额: {{ pageTotalAmtFormatted }}
      </div>
      <div class="pagination-container" v-show="total > 0">
        <el-pagination
          background
          :current-page="queryParams.pageNum"
          :page-size="queryParams.pageSize"
          :page-sizes="[10, 20, 30, 50]"
          :total="total"
          :pager-count="7"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import { listGzDepInventory } from "@/api/gzDepartment/gzDepInventory";
import hisChargeItemTableColumnsMixin from "@/mixins/hisChargeItemTableColumns";

export default {
  name: "GzDepInventorySummary",
  mixins: [hisChargeItemTableColumnsMixin],
  props: {
    queryParams: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      hisChargeFlatRow: true,
      loading: false, // A2：延后拉数前勿卡住转圈
      allSummaryRows: [],
      summaryList: [],
      total: 0,
      selectedRowKeys: [],
      tableHeight: 400
    };
  },
  computed: {
    calculateTotalQty() {
      const totalQty = (this.allSummaryRows || []).reduce((sum, item) => {
        return sum + (Number(item.totalQty) || 0);
      }, 0);
      return this.formatQty(totalQty);
    },
    calculateTotalAmt() {
      const totalAmt = (this.allSummaryRows || []).reduce((sum, item) => {
        return sum + (Number(item.totalAmt) || 0);
      }, 0);
      return '¥' + this.formatAmount(totalAmt);
    },
    pageTotalQty() {
      return this.formatQty((this.summaryList || []).reduce((sum, item) => {
        return sum + (Number(item.totalQty) || 0);
      }, 0));
    },
    pageTotalAmtFormatted() {
      const amt = (this.summaryList || []).reduce((sum, item) => {
        return sum + (Number(item.totalAmt) || 0);
      }, 0);
      return this.$options.filters && this.$options.filters.formatCurrency
        ? this.$options.filters.formatCurrency(amt)
        : ('¥' + this.formatAmount(amt));
    }
  },
  watch: {
    queryParams: {
      handler(val, oldVal) {
        if (!oldVal) {
          this.getList();
          return;
        }
        const pageOnly = val.pageNum !== oldVal.pageNum || val.pageSize !== oldVal.pageSize;
        const ignore = ['pageNum', 'pageSize'];
        const keys = Object.keys(val || {});
        const filterChanged = keys.some(k => {
          if (ignore.includes(k)) return false;
          return val[k] !== oldVal[k];
        });
        if (filterChanged) {
          this.getList();
          return;
        }
        if (pageOnly) {
          this.applySummaryPagination();
        }
      },
      deep: true
    }
  },
    mounted() {
    this.$nextTick(() => {
      this.syncTableScroll();
      this.updateTableHeight();
      setTimeout(() => this.updateTableHeight(), 80);
      requestAnimationFrame(() => {
        this.getList();
      });
    });
    window.addEventListener('resize', this.updateTableHeight);
  },
  updated() {
    this.$nextTick(() => {
      this.syncTableScroll();
      if (this.$refs.table) {
        this.$refs.table.doLayout();
      }
    });
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.updateTableHeight);
    if (this._headerScrollbarCleanup) {
      this._headerScrollbarCleanup();
    }
  },
  methods: {
    updateTableHeight() {
      this.$nextTick(() => {
        const panel = this.$refs.tablePanel;
        if (!panel) return;
        const h = Math.floor(panel.clientHeight);
        if (h > 120) {
          this.tableHeight = h;
          this.$nextTick(() => {
            if (this.$refs.table && this.$refs.table.doLayout) {
              this.$refs.table.doLayout();
            }
          });
        }
      });
    },
    getSummaryRowKey(row) {
      return (row && row._rowKey) || '';
    },
    gzDepRowClassName({ row }) {
      const key = this.getSummaryRowKey(row);
      if (key && this.selectedRowKeys.indexOf(key) !== -1) {
        return 'gz-dep-row-selected';
      }
      return '';
    },
    handleSelectionChange(selection) {
      this.selectedRowKeys = (selection || []).map(row => this.getSummaryRowKey(row));
    },
    handleSummaryRowDblclick(row) {
      const table = this.$refs.table;
      if (!table || !row) return;
      const key = this.getSummaryRowKey(row);
      const storeSelection = (table.store && table.store.states && table.store.states.selection) || table.selection || [];
      const selected = !!(key && (
        this.selectedRowKeys.indexOf(key) !== -1 ||
        storeSelection.some(r => this.getSummaryRowKey(r) === key)
      ));
      table.toggleRowSelection(row, !selected);
    },
    handleSizeChange(val) {
      this.queryParams.pageSize = val;
      this.queryParams.pageNum = 1;
    },
    handleCurrentChange(val) {
      this.queryParams.pageNum = val;
    },
    sortByStr(a, b, getVal) {
      const va = (getVal(a) || '').toString().trim();
      const vb = (getVal(b) || '').toString().trim();
      return va.localeCompare(vb, 'zh-CN');
    },
    sortByNum(a, b, getVal) {
      const va = Number(getVal(a));
      const vb = Number(getVal(b));
      if (isNaN(va) && isNaN(vb)) return 0;
      if (isNaN(va)) return 1;
      if (isNaN(vb)) return -1;
      return va - vb;
    },
    sortByMaterialCode(a, b) {
      return this.sortByStr(a, b, r => r.materialCode || '');
    },
    sortByMaterialName(a, b) {
      return this.sortByStr(a, b, r => r.materialName || '');
    },
    sortBySpeci(a, b) {
      return this.sortByStr(a, b, r => r.materialSpeci || '');
    },
    sortByModel(a, b) {
      return this.sortByStr(a, b, r => r.materialModel || '');
    },
    sortByUnitName(a, b) {
      return this.sortByStr(a, b, r => r.unitName || '');
    },
    sortByUnitPrice(a, b) {
      return this.sortByNum(a, b, r => r.unitPrice);
    },
    sortByTotalQty(a, b) {
      return this.sortByNum(a, b, r => r.totalQty);
    },
    sortByTotalAmt(a, b) {
      return this.sortByNum(a, b, r => r.totalAmt);
    },
    buildListQuery() {
      const params = { ...this.queryParams };
      const kw = params.materialKeyword != null ? String(params.materialKeyword).trim() : '';
      params.materialKeyword = kw || null;
      const code = params.inHospitalCode != null ? String(params.inHospitalCode).trim() : '';
      params.inHospitalCode = code || null;
      params.pageNum = 1;
      params.pageSize = 10000;
      return params;
    },
    applySummaryPagination() {
      const pageNum = Number(this.queryParams.pageNum) || 1;
      const pageSize = Number(this.queryParams.pageSize) || 10;
      const allRows = this.allSummaryRows || [];
      this.total = allRows.length;
      const start = (pageNum - 1) * pageSize;
      this.summaryList = allRows.slice(start, start + pageSize);
      this.$nextTick(() => {
        this.updateTableHeight();
        if (this.$refs.table) {
          this.$refs.table.doLayout();
        }
      });
    },
    getList() {
      this.loading = true;
      listGzDepInventory(this.buildListQuery()).then(response => {
        const detailList = response.rows || [];
        const summaryMap = {};

        detailList.forEach(item => {
          const material = item.material || {};
          const materialId = item.materialId || material.id;
          const materialName = material.name || '';
          const materialCode = material.code || material.id || '';
          const materialSpeci = material.speci || '';
          const materialModel = material.model || '';
          const departmentName = (item.department && item.department.name) || '';
          const unitName = (material.fdUnit && material.fdUnit.unitName) || material.unitName || '';

          const key = `${materialId}_${departmentName}`;

          if (!summaryMap[key]) {
            summaryMap[key] = {
              materialId: materialId,
              materialCode: materialCode,
              materialName: materialName,
              materialSpeci: materialSpeci,
              materialModel: materialModel,
              unitName: unitName,
              unitPrice: item.unitPrice || 0,
              totalQty: 0,
              totalAmt: 0,
              departmentName: departmentName,
              factoryName: (material.fdFactory && material.fdFactory.factoryName) || '',
              supplierName: (material.supplier && material.supplier.name) || '',
              registerNo: material.registerNo || '',
              periodDate: material.periodDate || null,
              packageSpeci: material.packageSpeci || '',
              financeCategoryName: (material.fdFinanceCategory && material.fdFinanceCategory.financeCategoryName) || '',
              warehouseCategoryName: (material.fdWarehouseCategory && material.fdWarehouseCategory.warehouseCategoryName) || '',
              hisChargeItemCode: material.hisChargeItemCode || material.hisChargeItemId || '',
              hisChargeItemName: material.hisChargeItemName || '',
              hisChargeItemSpeci: material.hisChargeItemSpeci || '',
              hisChargeItemUnit: material.hisChargeItemUnit || '',
              hisChargeItemPrice: material.hisChargeItemPrice,
            };
          }

          summaryMap[key].totalQty += Number(item.qty) || 0;
          summaryMap[key].totalAmt += Number(item.amt) || 0;
        });

        this.allSummaryRows = Object.values(summaryMap).map((row, idx) => {
          row._rowKey = `gz-dep-sum-${idx}-${row.materialCode || ''}-${row.departmentName || ''}`;
          return row;
        });
        if (Number(this.queryParams.pageNum) !== 1) {
          this.queryParams.pageNum = 1;
        }
        this.selectedRowKeys = [];
        this.applySummaryPagination();
        this.loading = false;
        this.$nextTick(() => {
          this.syncTableScroll();
          this.updateTableHeight();
          if (this.$refs.table) {
            this.$refs.table.doLayout();
          }
        });
      }).catch(() => {
        this.allSummaryRows = [];
        this.summaryList = [];
        this.total = 0;
        this.selectedRowKeys = [];
        this.loading = false;
        this.$nextTick(() => this.updateTableHeight());
      });
    },
    syncTableScroll() {
      const headerWrapper = this.$el?.querySelector('.el-table__header-wrapper');
      const bodyWrapper = this.$el?.querySelector('.el-table__body-wrapper');
      if (!headerWrapper || !bodyWrapper) return;

      const syncScroll = (source, target) => {
        if (source.scrollLeft !== target.scrollLeft) {
          target.scrollLeft = source.scrollLeft;
        }
      };
      const syncBodyToHeader = () => syncScroll(bodyWrapper, headerWrapper);
      const syncHeaderToBody = () => syncScroll(headerWrapper, bodyWrapper);

      if (this._syncBodyToHeader) {
        bodyWrapper.removeEventListener('scroll', this._syncBodyToHeader);
      }
      if (this._syncHeaderToBody) {
        headerWrapper.removeEventListener('scroll', this._syncHeaderToBody);
      }
      this._syncBodyToHeader = syncBodyToHeader;
      this._syncHeaderToBody = syncHeaderToBody;
      bodyWrapper.addEventListener('scroll', syncBodyToHeader, { passive: true });
      headerWrapper.addEventListener('scroll', syncHeaderToBody, { passive: true });
      this._headerScrollbarCleanup = () => {
        if (this._syncBodyToHeader) {
          bodyWrapper?.removeEventListener('scroll', this._syncBodyToHeader);
        }
        if (this._syncHeaderToBody) {
          headerWrapper?.removeEventListener('scroll', this._syncHeaderToBody);
        }
      };
    }
  }
};
</script>

<style scoped>
.gz-dep-table-panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  width: 100%;
}
.table-container {
  margin: 0;
  overflow: hidden;
  width: 100%;
  min-width: 0;
  min-height: 0;
  position: relative;
  flex: 1 1 auto;
}
.table-container ::v-deep .el-table__header-wrapper {
  overflow-x: hidden !important;
  overflow-y: hidden !important;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar {
  width: 8px !important;
  height: 12px !important;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 3px !important;
}
.table-container ::v-deep .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #a8a8a8 !important;
  border-radius: 3px !important;
  background-clip: padding-box;
  border: 2px solid transparent;
}
.table-container ::v-deep .el-table th.el-table__cell {
  padding: 4px 6px !important;
}
.table-container ::v-deep .el-table td.el-table__cell {
  padding: 10px 6px !important;
}
.table-container ::v-deep .el-table thead th.el-table__cell > .cell,
.table-container ::v-deep .el-table tbody td.el-table__cell > .cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 23px;
}
.table-container ::v-deep .el-table th.ctk-col-left .cell,
.table-container ::v-deep .el-table td.ctk-col-left .cell {
  text-align: left !important;
  justify-content: flex-start !important;
}
</style>
